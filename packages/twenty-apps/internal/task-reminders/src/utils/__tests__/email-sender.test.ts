import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createApplicationEmailSender,
  isSendErrorRetryable,
} from 'src/utils/email-sender';
import { type MetadataRequest } from 'src/utils/post-metadata-request';

afterEach(() => {
  vi.useRealTimers();
});

const CONTENT = { subject: 'Reminder', text: 'Hi', html: '<p>Hi</p>' };

const QUEUED = { sendApplicationEmail: { queuedEmailCount: 1 } };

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

  it('retries a refused connection reported by native fetch', () => {
    const refused = Object.assign(new Error('connect ECONNREFUSED'), {
      code: 'ECONNREFUSED',
    });

    expect(
      isSendErrorRetryable(
        Object.assign(new TypeError('fetch failed'), { cause: refused }),
      ),
    ).toBe(true);
    expect(
      isSendErrorRetryable(
        Object.assign(new TypeError('fetch failed'), {
          // What Node raises when every resolved address refused.
          cause: Object.assign(new Error(''), { errors: [refused, refused] }),
        }),
      ),
    ).toBe(true);
    expect(
      isSendErrorRetryable(
        Object.assign(new TypeError('fetch failed'), {
          cause: Object.assign(new Error('read ECONNRESET'), {
            code: 'ECONNRESET',
          }),
        }),
      ),
    ).toBe(false);
  });

  it('does not retry errors that can come after the email was queued', () => {
    expect(isSendErrorRetryable(new Error('Gateway Timeout: '))).toBe(false);
    expect(isSendErrorRetryable(new Error('Bad Gateway: 502'))).toBe(false);
    expect(isSendErrorRetryable(new Error('Service Unavailable: 503'))).toBe(
      false,
    );
    expect(isSendErrorRetryable(new Error('fetch failed'))).toBe(false);
    expect(isSendErrorRetryable(new Error('socket hang up'))).toBe(false);
  });
});

describe('createApplicationEmailSender', () => {
  it('asks the server to email the workspace member, never an address', async () => {
    const request = vi.fn<MetadataRequest>(async () => QUEUED);
    const sendEmail = createApplicationEmailSender({ request });

    await sendEmail({
      recipientWorkspaceMemberId: 'member-1',
      content: CONTENT,
    });

    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][0].query).toContain('sendApplicationEmail');
    expect(request.mock.calls[0][0].variables).toEqual({
      input: {
        recipientWorkspaceMemberIds: ['member-1'],
        subject: 'Reminder',
        text: 'Hi',
        html: '<p>Hi</p>',
      },
    });
  });

  it('fails when the server queued nothing, so the send is not counted', async () => {
    const sendEmail = createApplicationEmailSender({
      request: async () => ({ sendApplicationEmail: { queuedEmailCount: 0 } }),
    });

    await expect(
      sendEmail({ recipientWorkspaceMemberId: 'member-1', content: CONTENT }),
    ).rejects.toThrow('No email was queued for workspace member member-1');
  });

  it('sends once when the gateway times out, so the email is not duplicated', async () => {
    const error = new Error('Gateway Timeout: 504');
    const request = vi.fn<MetadataRequest>(async () => {
      throw error;
    });
    const sendEmail = createApplicationEmailSender({ request });

    await expect(
      sendEmail({ recipientWorkspaceMemberId: 'member-1', content: CONTENT }),
    ).rejects.toBe(error);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('retries a rate-limited send', async () => {
    vi.useFakeTimers();
    let attempts = 0;
    const request = vi.fn<MetadataRequest>(async () => {
      attempts += 1;

      if (attempts === 1) {
        throw new Error('Limit reached (500 tokens per 60000 ms)');
      }

      return QUEUED;
    });
    const sendEmail = createApplicationEmailSender({ request });

    const promise = sendEmail({
      recipientWorkspaceMemberId: 'member-1',
      content: CONTENT,
    });

    await vi.advanceTimersByTimeAsync(16_000);

    await expect(promise).resolves.toBeUndefined();
    expect(request).toHaveBeenCalledTimes(2);
  });
});
