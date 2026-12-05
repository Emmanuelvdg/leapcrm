import { type MetadataApiClient } from 'twenty-client-sdk/metadata';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createEmailingDomainSender,
  isSendErrorRetryable,
} from 'src/utils/email-sender';

afterEach(() => {
  vi.useRealTimers();
});

const CONTENT = { subject: 'Reminder', text: 'Hi', html: '<p>Hi</p>' };

const createClient = (sendMutation: () => Promise<unknown>) => {
  const query = vi.fn().mockResolvedValue({
    getEmailingDomains: [
      { id: 'domain-1', domain: 'mail.example.com', status: 'VERIFIED' },
    ],
  });
  const mutation = vi.fn(sendMutation);

  return {
    client: { query, mutation } as unknown as MetadataApiClient,
    mutation,
  };
};

describe('isSendErrorRetryable', () => {
  it('retries rate limits, which are rejected before anything is sent', () => {
    expect(
      isSendErrorRetryable(
        new Error('Limit reached (500 tokens per 60000 ms)'),
      ),
    ).toBe(true);
    expect(isSendErrorRetryable(new Error('Too Many Requests: '))).toBe(true);
    expect(isSendErrorRetryable(new Error('connect ECONNREFUSED'))).toBe(true);
  });

  it('does not retry errors that can come after the email went out', () => {
    expect(isSendErrorRetryable(new Error('Gateway Timeout: '))).toBe(false);
    expect(isSendErrorRetryable(new Error('Bad Gateway: 502'))).toBe(false);
    expect(isSendErrorRetryable(new Error('Service Unavailable: 503'))).toBe(
      false,
    );
    expect(isSendErrorRetryable(new Error('fetch failed'))).toBe(false);
    expect(isSendErrorRetryable(new Error('socket hang up'))).toBe(false);
  });
});

describe('createEmailingDomainSender', () => {
  it('sends once when the gateway times out, so the email is not duplicated', async () => {
    const error = new Error('Gateway Timeout: 504');
    const { client, mutation } = createClient(async () => {
      throw error;
    });
    const sendEmail = await createEmailingDomainSender({
      client,
      fromAddress: 'reminders@mail.example.com',
    });

    await expect(
      sendEmail({ to: 'asha@example.com', content: CONTENT }),
    ).rejects.toBe(error);
    expect(mutation).toHaveBeenCalledTimes(1);
  });

  it('retries a rate-limited send', async () => {
    vi.useFakeTimers();
    let attempts = 0;
    const { client, mutation } = createClient(async () => {
      attempts += 1;

      if (attempts === 1) {
        throw new Error('Limit reached (500 tokens per 60000 ms)');
      }

      return { sendEmailViaEmailingDomain: { messageId: 'message-1' } };
    });
    const sendEmail = await createEmailingDomainSender({
      client,
      fromAddress: 'reminders@mail.example.com',
    });

    const promise = sendEmail({ to: 'asha@example.com', content: CONTENT });

    await vi.advanceTimersByTimeAsync(16_000);

    await expect(promise).resolves.toBeUndefined();
    expect(mutation).toHaveBeenCalledTimes(2);
  });
});
