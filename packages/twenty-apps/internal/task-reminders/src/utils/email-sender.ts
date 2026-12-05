import { type MetadataApiClient } from 'twenty-client-sdk/metadata';

import { type EmailContent } from 'src/utils/build-task-emails';
import {
  executeWithRetry,
  isRateLimitError,
} from 'src/utils/execute-with-retry';
import {
  type MetadataRequest,
  postMetadataRequest,
} from 'src/utils/post-metadata-request';

export type SendEmail = (input: {
  recipientWorkspaceMemberId: string;
  content: EmailContent;
}) => Promise<void>;

const SEND_APPLICATION_EMAIL_MUTATION = `
  mutation SendApplicationEmail($input: SendApplicationEmailInput!) {
    sendApplicationEmail(input: $input) {
      queuedEmailCount
    }
  }
`;

// A gateway timeout, a 5xx from a proxy or a dropped connection can come
// after the server queued the email, so retrying could send it twice; the
// next run retries a send that really failed. Rate limits and refused
// connections happen before the server acts.
export const isSendErrorRetryable = (error: unknown): boolean =>
  isRateLimitError(error) ||
  /\beconnrefused\b/i.test(
    error instanceof Error ? error.message : String(error),
  );

// The server resolves the address from the workspace member and sends from
// its own transactional mailer, the one used for password resets.
export const createApplicationEmailSender = ({
  request = postMetadataRequest,
  deadlineAt,
}: {
  request?: MetadataRequest;
  deadlineAt?: number;
} = {}): SendEmail => {
  return async ({ recipientWorkspaceMemberId, content }) => {
    const { sendApplicationEmail } = (await executeWithRetry(
      () =>
        request({
          query: SEND_APPLICATION_EMAIL_MUTATION,
          variables: {
            input: {
              recipientWorkspaceMemberIds: [recipientWorkspaceMemberId],
              subject: content.subject,
              text: content.text,
              html: content.html,
            },
          },
        }),
      { deadlineAt, isRetryable: isSendErrorRetryable },
    )) as { sendApplicationEmail: { queuedEmailCount: number } };

    // The member left the workspace or has no email since it was read.
    if (sendApplicationEmail.queuedEmailCount === 0) {
      throw new Error(
        `No email was queued for workspace member ${recipientWorkspaceMemberId}`,
      );
    }
  };
};

export const fetchWorkspaceBaseUrl = async ({
  client,
  deadlineAt,
}: {
  client: MetadataApiClient;
  deadlineAt?: number;
}): Promise<string | null> => {
  try {
    const { currentWorkspace } = (await executeWithRetry(
      () =>
        client.query({
          currentWorkspace: {
            workspaceUrls: { customUrl: true, subdomainUrl: true },
          },
        }),
      { deadlineAt },
    )) as {
      currentWorkspace: {
        workspaceUrls: {
          customUrl?: string | null;
          subdomainUrl?: string | null;
        };
      } | null;
    };
    const urls = currentWorkspace?.workspaceUrls;
    const baseUrl = urls?.customUrl || urls?.subdomainUrl || null;

    return baseUrl ? baseUrl.replace(/\/+$/, '') : null;
  } catch (error) {
    // Emails still go out, only without links.
    console.warn(
      `Task reminders could not read the workspace URL: ${error instanceof Error ? error.message : String(error)}`,
    );

    return null;
  }
};
