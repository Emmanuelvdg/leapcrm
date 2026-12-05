import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  executeWithRetry,
  getRetryDelayMs,
} from 'src/utils/execute-with-retry';

const RATE_LIMIT_ERROR = new Error('Limit reached (500 tokens per 60000 ms)');

afterEach(() => {
  vi.useRealTimers();
});

describe('getRetryDelayMs', () => {
  it('retries the application rate limit after a quarter of its window, doubling up to the full window', () => {
    expect(getRetryDelayMs({ error: RATE_LIMIT_ERROR, attempt: 1 })).toBe(
      15_000,
    );
    expect(getRetryDelayMs({ error: RATE_LIMIT_ERROR, attempt: 2 })).toBe(
      30_000,
    );
    expect(getRetryDelayMs({ error: RATE_LIMIT_ERROR, attempt: 4 })).toBe(
      60_000,
    );
  });

  it('reads the window from the error so a configured limit is honored', () => {
    expect(
      getRetryDelayMs({
        error: new Error('Limit reached (100 tokens per 10000 ms)'),
        attempt: 1,
      }),
    ).toBe(2_500);
  });

  it('retries HTTP rate limits and gateway errors with backoff', () => {
    expect(
      getRetryDelayMs({ error: new Error('Too Many Requests: '), attempt: 1 }),
    ).toBe(2_000);
    expect(
      getRetryDelayMs({ error: new Error('Bad Gateway: <html>'), attempt: 2 }),
    ).toBe(4_000);
  });

  it('does not retry other errors', () => {
    expect(
      getRetryDelayMs({
        error: new Error('Field "leadStatus" is not defined'),
        attempt: 1,
      }),
    ).toBeNull();
  });
});

describe('executeWithRetry', () => {
  it('retries after the application rate limit and returns the result', async () => {
    vi.useFakeTimers();
    const execute = vi
      .fn()
      .mockRejectedValueOnce(RATE_LIMIT_ERROR)
      .mockResolvedValueOnce('done');

    const promise = executeWithRetry(execute);

    await vi.advanceTimersByTimeAsync(16_000);

    await expect(promise).resolves.toBe('done');
    expect(execute).toHaveBeenCalledTimes(2);
  });

  it('rethrows instead of waiting past the deadline', async () => {
    const execute = vi.fn().mockRejectedValue(RATE_LIMIT_ERROR);

    await expect(
      executeWithRetry(execute, { deadlineAt: Date.now() + 500 }),
    ).rejects.toBe(RATE_LIMIT_ERROR);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it('shortens the wait so the retry happens by the deadline', async () => {
    vi.useFakeTimers();
    const execute = vi
      .fn()
      .mockRejectedValueOnce(RATE_LIMIT_ERROR)
      .mockResolvedValueOnce('done');

    const promise = executeWithRetry(execute, {
      deadlineAt: Date.now() + 5_000,
    });

    await vi.advanceTimersByTimeAsync(5_000);

    await expect(promise).resolves.toBe('done');
  });

  it('does not retry errors that are not transient', async () => {
    const error = new Error('Invalid filter');
    const execute = vi.fn().mockRejectedValue(error);

    await expect(executeWithRetry(execute)).rejects.toBe(error);
    expect(execute).toHaveBeenCalledTimes(1);
  });
});
