import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { In } from 'typeorm';

import {
  APPLICATION_EMAIL_HTML_MAX_LENGTH,
  APPLICATION_EMAIL_MAX_RECIPIENTS,
  APPLICATION_EMAIL_SUBJECT_MAX_LENGTH,
  APPLICATION_EMAIL_TEXT_MAX_LENGTH,
} from 'src/engine/core-modules/application/application-email/constants/application-email.constant';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { EmailService } from 'src/engine/core-modules/email/email.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { GlobalWorkspaceOrmManager } from 'src/engine/twenty-orm/global-workspace-datasource/global-workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

export type SendApplicationEmailArgs = {
  workspaceId: string;
  recipientWorkspaceMemberIds: string[];
  subject: string;
  text: string;
  html?: string | null;
};

const throwInvalidInput = (message: string): never => {
  throw new ApplicationException(
    message,
    ApplicationExceptionCode.INVALID_INPUT,
  );
};

@Injectable()
export class ApplicationEmailService {
  constructor(
    private readonly globalWorkspaceOrmManager: GlobalWorkspaceOrmManager,
    private readonly emailService: EmailService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  // Returns how many emails were queued; the worker's EmailSenderJob sends
  // them through the configured EMAIL_DRIVER.
  async sendToWorkspaceMembers({
    workspaceId,
    recipientWorkspaceMemberIds,
    subject,
    text,
    html,
  }: SendApplicationEmailArgs): Promise<number> {
    // Line breaks in a subject would end up in the mail headers.
    const normalizedSubject = subject.replace(/[\r\n]+/g, ' ').trim();

    if (!isNonEmptyString(normalizedSubject)) {
      throwInvalidInput('Email subject is required');
    }

    if (!isNonEmptyString(text.trim())) {
      throwInvalidInput('Email text is required');
    }

    if (
      normalizedSubject.length > APPLICATION_EMAIL_SUBJECT_MAX_LENGTH ||
      text.length > APPLICATION_EMAIL_TEXT_MAX_LENGTH ||
      (html?.length ?? 0) > APPLICATION_EMAIL_HTML_MAX_LENGTH
    ) {
      throwInvalidInput('Email is too long');
    }

    const uniqueWorkspaceMemberIds = [
      ...new Set(recipientWorkspaceMemberIds.filter(isNonEmptyString)),
    ];

    if (uniqueWorkspaceMemberIds.length > APPLICATION_EMAIL_MAX_RECIPIENTS) {
      throwInvalidInput(
        `An email can have at most ${APPLICATION_EMAIL_MAX_RECIPIENTS} recipients`,
      );
    }

    const recipientEmails = await this.findWorkspaceMemberEmails({
      workspaceId,
      workspaceMemberIds: uniqueWorkspaceMemberIds,
    });

    const from = `${this.twentyConfigService.get(
      'EMAIL_FROM_NAME',
    )} <${this.twentyConfigService.get('EMAIL_FROM_ADDRESS')}>`;

    // A failed enqueue throws so the app sees the send failed and can retry;
    // with one recipient per call nothing is sent twice.
    for (const recipientEmail of recipientEmails) {
      await this.emailService.send({
        from,
        to: recipientEmail,
        subject: normalizedSubject,
        text,
        ...(isNonEmptyString(html) ? { html } : {}),
      });
    }

    return recipientEmails.length;
  }

  // Addresses only ever come from members of the token's workspace, so the
  // API cannot be used to mail outsiders.
  private async findWorkspaceMemberEmails({
    workspaceId,
    workspaceMemberIds,
  }: {
    workspaceId: string;
    workspaceMemberIds: string[];
  }): Promise<string[]> {
    if (workspaceMemberIds.length === 0) {
      return [];
    }

    const workspaceMembers =
      await this.globalWorkspaceOrmManager.executeInWorkspaceContext(
        async () => {
          const workspaceMemberRepository =
            await this.globalWorkspaceOrmManager.getRepository<WorkspaceMemberWorkspaceEntity>(
              workspaceId,
              'workspaceMember',
              { shouldBypassPermissionChecks: true },
            );

          return workspaceMemberRepository.find({
            where: { id: In(workspaceMemberIds) },
          });
        },
        buildSystemAuthContext(workspaceId),
      );

    const emailsByLowercaseEmail = new Map<string, string>();

    for (const workspaceMember of workspaceMembers) {
      const email = workspaceMember.userEmail?.trim();

      if (isNonEmptyString(email)) {
        emailsByLowercaseEmail.set(email.toLowerCase(), email);
      }
    }

    return [...emailsByLowercaseEmail.values()];
  }
}
