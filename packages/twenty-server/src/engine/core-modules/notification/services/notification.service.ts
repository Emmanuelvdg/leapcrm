import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { In, IsNull, Repository } from 'typeorm';

import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { EmailService } from 'src/engine/core-modules/email/email.service';
import { NotificationEntity } from 'src/engine/core-modules/notification/entities/notification.entity';
import { NotificationExceptionCode } from 'src/engine/core-modules/notification/notification-exception-code.enum';
import { NotificationException } from 'src/engine/core-modules/notification/notification.exception';
import { normalizeNotificationLink } from 'src/engine/core-modules/notification/utils/normalize-notification-link.util';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { GlobalWorkspaceOrmManager } from 'src/engine/twenty-orm/global-workspace-datasource/global-workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

export const NOTIFICATION_LIST_DEFAULT_LIMIT = 50;
export const NOTIFICATION_LIST_MAX_LIMIT = 200;

export type CreateNotificationsArgs = {
  workspaceId: string;
  recipientWorkspaceMemberIds: string[];
  title: string;
  body?: string | null;
  link?: string | null;
  source?: string | null;
  shouldSendEmail?: boolean;
};

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectWorkspaceScopedRepository(NotificationEntity)
    private readonly notificationRepository: WorkspaceScopedRepository<NotificationEntity>,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly globalWorkspaceOrmManager: GlobalWorkspaceOrmManager,
    private readonly emailService: EmailService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  async createNotifications({
    workspaceId,
    recipientWorkspaceMemberIds,
    title,
    body,
    link,
    source,
    shouldSendEmail = false,
  }: CreateNotificationsArgs): Promise<NotificationEntity[]> {
    const trimmedTitle = title?.trim();

    if (!isNonEmptyString(trimmedTitle)) {
      throw new NotificationException(
        'Notification title is required',
        NotificationExceptionCode.INVALID_NOTIFICATION_INPUT,
      );
    }

    const normalizedLink = normalizeNotificationLink(link);
    const trimmedBody = body?.trim();
    const normalizedBody = isNonEmptyString(trimmedBody) ? trimmedBody : null;

    // Recipients are re-read here so ids from a stale workflow context or an
    // app payload never produce rows for members who have left the workspace.
    const recipients = await this.findWorkspaceMembers({
      workspaceId,
      workspaceMemberIds: recipientWorkspaceMemberIds,
    });

    if (recipients.length === 0) {
      return [];
    }

    const notifications = await this.notificationRepository.insertAndReturnMany(
      workspaceId,
      recipients.map((recipient) => ({
        recipientWorkspaceMemberId: recipient.id,
        title: trimmedTitle,
        body: normalizedBody,
        link: normalizedLink,
        source: source ?? null,
      })),
    );

    if (shouldSendEmail) {
      await this.sendNotificationEmails({
        workspaceId,
        recipients,
        title: trimmedTitle,
        body: normalizedBody,
        link: normalizedLink,
      });
    }

    return notifications;
  }

  async findForWorkspaceMember({
    workspaceId,
    workspaceMemberId,
    isUnreadOnly = false,
    limit = NOTIFICATION_LIST_DEFAULT_LIMIT,
  }: {
    workspaceId: string;
    workspaceMemberId: string;
    isUnreadOnly?: boolean;
    limit?: number;
  }): Promise<NotificationEntity[]> {
    return this.notificationRepository.find(workspaceId, {
      where: {
        recipientWorkspaceMemberId: workspaceMemberId,
        ...(isUnreadOnly ? { readAt: IsNull() } : {}),
      },
      order: { createdAt: 'DESC' },
      take: Math.min(Math.max(limit, 1), NOTIFICATION_LIST_MAX_LIMIT),
    });
  }

  async countUnreadForWorkspaceMember({
    workspaceId,
    workspaceMemberId,
  }: {
    workspaceId: string;
    workspaceMemberId: string;
  }): Promise<number> {
    return this.notificationRepository.count(workspaceId, {
      where: {
        recipientWorkspaceMemberId: workspaceMemberId,
        readAt: IsNull(),
      },
    });
  }

  // Scoped by recipient so a member can never mark someone else's rows.
  async markAsRead({
    workspaceId,
    workspaceMemberId,
    notificationIds,
  }: {
    workspaceId: string;
    workspaceMemberId: string;
    notificationIds?: string[];
  }): Promise<number> {
    if (isDefined(notificationIds) && notificationIds.length === 0) {
      return 0;
    }

    const result = await this.notificationRepository.update(
      workspaceId,
      {
        recipientWorkspaceMemberId: workspaceMemberId,
        readAt: IsNull(),
        ...(isDefined(notificationIds) ? { id: In(notificationIds) } : {}),
      },
      { readAt: new Date() },
    );

    return result.affected ?? 0;
  }

  private async findWorkspaceMembers({
    workspaceId,
    workspaceMemberIds,
  }: {
    workspaceId: string;
    workspaceMemberIds: string[];
  }): Promise<WorkspaceMemberWorkspaceEntity[]> {
    const uniqueWorkspaceMemberIds = [
      ...new Set(workspaceMemberIds.filter(isNonEmptyString)),
    ];

    if (uniqueWorkspaceMemberIds.length === 0) {
      return [];
    }

    return this.globalWorkspaceOrmManager.executeInWorkspaceContext(
      async () => {
        const workspaceMemberRepository =
          await this.globalWorkspaceOrmManager.getRepository<WorkspaceMemberWorkspaceEntity>(
            workspaceId,
            'workspaceMember',
            { shouldBypassPermissionChecks: true },
          );

        return workspaceMemberRepository.find({
          where: { id: In(uniqueWorkspaceMemberIds) },
        });
      },
      buildSystemAuthContext(workspaceId),
    );
  }

  private async sendNotificationEmails({
    workspaceId,
    recipients,
    title,
    body,
    link,
  }: {
    workspaceId: string;
    recipients: WorkspaceMemberWorkspaceEntity[];
    title: string;
    body: string | null;
    link: string | null;
  }): Promise<void> {
    const absoluteLink = await this.buildAbsoluteLink({ workspaceId, link });

    // Plain text only: title and body come from workflow authors and apps, so
    // no HTML part is rendered that could carry injected markup.
    const text = [body, absoluteLink].filter(isNonEmptyString).join('\n\n');

    const from = `${this.twentyConfigService.get(
      'EMAIL_FROM_NAME',
    )} <${this.twentyConfigService.get('EMAIL_FROM_ADDRESS')}>`;

    for (const recipient of recipients) {
      if (!isNonEmptyString(recipient.userEmail)) {
        continue;
      }

      try {
        await this.emailService.send({
          to: recipient.userEmail,
          from,
          subject: title,
          text: isNonEmptyString(text) ? text : title,
        });
      } catch (error) {
        this.logger.warn(
          `Failed to queue notification email for workspace member ${recipient.id}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
  }

  private async buildAbsoluteLink({
    workspaceId,
    link,
  }: {
    workspaceId: string;
    link: string | null;
  }): Promise<string | null> {
    if (!isNonEmptyString(link) || !link.startsWith('/')) {
      return link;
    }

    const workspace = await this.workspaceRepository.findOne({
      where: { id: workspaceId },
    });

    if (!isDefined(workspace)) {
      return null;
    }

    const workspaceUrl = this.workspaceDomainsService.buildWorkspaceURL({
      workspace,
    });

    // Passing the whole link as a pathname would percent-encode its ? and #.
    const parsedLink = new URL(link, workspaceUrl);

    workspaceUrl.pathname = parsedLink.pathname;
    workspaceUrl.search = parsedLink.search;
    workspaceUrl.hash = parsedLink.hash;

    return workspaceUrl.toString();
  }
}
