import { type MetadataApiClient } from 'twenty-client-sdk/metadata';

import { type EmailContent } from 'src/utils/build-task-emails';
import {
  executeWithRetry,
  isRateLimitError,
} from 'src/utils/execute-with-retry';

export type SendEmail = (input: {
  to: string;
  content: EmailContent;
}) => Promise<void>;

type EmailingDomain = { id: string; domain: string; status: string };

const getDomain = (address: string): string =>
  address.slice(address.lastIndexOf('@') + 1).toLowerCase();

// A gateway timeout, a 5xx from a proxy or a dropped connection can come
// after the provider accepted the email, so retrying could send it twice;
// the next run retries a send that really failed. Rate limits and refused
// connections happen before the server acts.
export const isSendErrorRetryable = (error: unknown): boolean =>
  isRateLimitError(error) ||
  /\beconnrefused\b/i.test(
    error instanceof Error ? error.message : String(error),
  );

// Apps cannot reach the server's transactional mailer, so mail goes through
// the workspace's verified emailing domain, the one supported send path an
// app token can call.
export const createEmailingDomainSender = async ({
  client,
  fromAddress,
  deadlineAt,
}: {
  client: MetadataApiClient;
  fromAddress: string;
  deadlineAt?: number;
}): Promise<SendEmail> => {
  const { getEmailingDomains } = (await executeWithRetry(
    () =>
      client.query({
        getEmailingDomains: { id: true, domain: true, status: true },
      }),
    { deadlineAt },
  )) as { getEmailingDomains: EmailingDomain[] };
  const fromDomain = getDomain(fromAddress);
  const emailingDomain = getEmailingDomains.find(
    (domain) =>
      domain.domain.toLowerCase() === fromDomain &&
      domain.status === 'VERIFIED',
  );

  if (!emailingDomain) {
    throw new Error(
      `No verified emailing domain matches the sender ${fromAddress}. Verify ${fromDomain} as a sending domain under Settings > Communication > Emails, or change REMINDER_FROM_ADDRESS.`,
    );
  }

  return async ({ to, content }) => {
    await executeWithRetry(
      () =>
        client.mutation({
          sendEmailViaEmailingDomain: {
            __args: {
              input: {
                emailingDomainId: emailingDomain.id,
                from: fromAddress,
                to: [to],
                subject: content.subject,
                text: content.text,
                html: content.html,
              },
            },
            messageId: true,
          },
        }),
      { deadlineAt, isRetryable: isSendErrorRetryable },
    );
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
