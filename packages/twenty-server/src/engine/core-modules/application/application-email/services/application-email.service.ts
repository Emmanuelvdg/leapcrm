import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { In } from 'typeorm';

import {
  APPLICATION_EMAIL_HTML_MAX_LENGTH,
  APPLICATION_EMAIL_MAX_RECIPIENTS,
  APPLICATION_EMAIL_RECIPIENT_THROTTLE_LIMIT,
  APPLICATION_EMAIL_RECIPIENT_THROTTLE_TTL_IN_MS,
  APPLICATION_EMAIL_SENDER_NAME_MAX_LENGTH,
  APPLICATION_EMAIL_SUBJECT_MAX_LENGTH,
  APPLICATION_EMAIL_TEXT_MAX_LENGTH,
} from 'src/engine/core-modules/application/application-email/constants/application-email.constant';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { EmailService } from 'src/engine/core-modules/email/email.service';
import { escapeHtml } from 'src/engine/core-modules/emailing-domain/utils/escape-html.util';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { GlobalWorkspaceOrmManager } from 'src/engine/twenty-orm/global-workspace-datasource/global-workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

export type SendApplicationEmailArgs = {
  workspace: Pick<FlatWorkspace, 'id' | 'displayName'>;
  application: Pick<FlatApplication, 'id' | 'name'>;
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

// Quotes, angle brackets and line breaks could end the quoted display name
// or inject headers, so they are dropped rather than escaped.
const sanitizeDisplayName = (value: string): string =>
  value
    .replace(/["\\<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const appendHtmlFooter = (html: string, footerHtml: string): string => {
  const bodyCloseIndex = html.toLowerCase().lastIndexOf('</body>');

  return bodyCloseIndex === -1
    ? `${html}${footerHtml}`
    : `${html.slice(0, bodyCloseIndex)}${footerHtml}${html.slice(bodyCloseIndex)}`;
};

@Injectable()
export class ApplicationEmailService {
  constructor(
    private readonly globalWorkspaceOrmManager: GlobalWorkspaceOrmManager,
    private readonly emailService: EmailService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly throttlerService: ThrottlerService,
  ) {}

  // Returns how many emails were queued; the worker's EmailSenderJob sends
  // them through the configured EMAIL_DRIVER.
  async sendToWorkspaceMembers({
    workspace,
    application,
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
      workspaceId: workspace.id,
      workspaceMemberIds: uniqueWorkspaceMemberIds,
    });

    if (recipientEmails.length === 0) {
      return 0;
    }

    // Throws "Limit reached (<tokens> tokens per <ms> ms)" before anything is
    // queued, which apps treat as safe to retry.
    await this.throttlerService.tokenBucketThrottleOrThrow(
      `application-email:throttler:${workspace.id}:${application.id}`,
      recipientEmails.length,
      APPLICATION_EMAIL_RECIPIENT_THROTTLE_LIMIT,
      APPLICATION_EMAIL_RECIPIENT_THROTTLE_TTL_IN_MS,
    );

    const applicationName =
      sanitizeDisplayName(application.name).slice(
        0,
        APPLICATION_EMAIL_SENDER_NAME_MAX_LENGTH,
      ) || 'An app';

    // The app's name leads the sender so its mail cannot pass for the
    // server's own password reset or invitation emails.
    const fromDisplayName = sanitizeDisplayName(
      `${applicationName} via ${this.twentyConfigService.get('EMAIL_FROM_NAME')}`,
    );
    const from = `"${fromDisplayName}" <${this.twentyConfigService.get(
      'EMAIL_FROM_ADDRESS',
    )}>`;

    const workspaceName = sanitizeDisplayName(workspace.displayName ?? '');
    const footerText = isNonEmptyString(workspaceName)
      ? `This email was sent by the ${applicationName} app installed in the ${workspaceName} workspace.`
      : `This email was sent by the ${applicationName} app installed in your workspace.`;
    const footerHtml = `<hr style="border:none;border-top:1px solid #e5e5e5;margin:24px 0 12px" /><p style="color:#666666;font-size:12px;margin:0">${escapeHtml(footerText)}</p>`;

    // A failed enqueue throws so the app sees the send failed and can retry;
    // with one recipient per call nothing is sent twice.
    for (const recipientEmail of recipientEmails) {
      await this.emailService.send({
        from,
        to: recipientEmail,
        subject: normalizedSubject,
        text: `${text}\n\n--\n${footerText}`,
        ...(isNonEmptyString(html)
          ? { html: appendHtmlFooter(html, footerHtml) }
          : {}),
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
