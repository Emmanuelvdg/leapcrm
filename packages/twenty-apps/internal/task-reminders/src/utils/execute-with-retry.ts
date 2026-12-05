const MAX_ATTEMPTS = 5;
const INITIAL_RETRY_DELAY_MS = 2_000;
const MAX_RETRY_DELAY_MS = 30_000;
const MAX_JITTER_MS = 1_000;
const MIN_USEFUL_RETRY_DELAY_MS = 1_000;

// The client SDK surfaces HTTP failures as plain Error messages built from the
// status text and raw response body, so retryability has to be detected from
// the message text. Covers rate limiting (429, Cloudflare 1015), transient
// gateway errors (502/503/504) and network-level failures.
const RETRYABLE_ERROR_PATTERN =
  /\b(429|1015|too many requests|rate ?limit\w*|502|503|504|bad gateway|gateway time-?out|service unavailable|timed? ?out|fetch failed|econnreset|econnrefused|socket hang up)\b/i;

// The server throttles app-token calls with a token bucket shared by every
// workspace the app is installed in, and reports it as a GraphQL error
// (HTTP 200) whose message is "Limit reached (<tokens> tokens per <ms> ms)".
const APPLICATION_RATE_LIMIT_PATTERN =
  /limit reached \((\d+) tokens? per (\d+) ?ms\)/i;

const HTTP_RATE_LIMIT_PATTERN =
  /\b(429|1015|too many requests|rate ?limit\w*)\b/i;

// A quarter of the window refills a quarter of the bucket, enough for the
// next requests even when other workspaces share it.
const RATE_LIMIT_WINDOW_FRACTION_PER_ATTEMPT = 0.25;

const sleep = (durationMs: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, durationMs));

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

// A rate-limited request is rejected before the server acts on it, so it is
// safe to repeat even a call that must not run twice.
export const isRateLimitError = (error: unknown): boolean => {
  const message = getErrorMessage(error);

  return (
    APPLICATION_RATE_LIMIT_PATTERN.test(message) ||
    HTTP_RATE_LIMIT_PATTERN.test(message)
  );
};

const parseRetryAfterMs = (error: unknown): number | undefined => {
  const match = getErrorMessage(error).match(/"retry_after"\s*:\s*(\d+)/);
  return match ? Number(match[1]) * 1_000 : undefined;
};

const parseRateLimitWindowMs = (error: unknown): number | undefined => {
  const match = getErrorMessage(error).match(APPLICATION_RATE_LIMIT_PATTERN);
  return match ? Number(match[2]) : undefined;
};

// Returns how long to wait before retrying after the given attempt, or null
// when the error is not worth retrying.
export const getRetryDelayMs = ({
  error,
  attempt,
}: {
  error: unknown;
  attempt: number;
}): number | null => {
  const rateLimitWindowMs = parseRateLimitWindowMs(error);

  if (rateLimitWindowMs !== undefined) {
    return Math.min(
      rateLimitWindowMs *
        RATE_LIMIT_WINDOW_FRACTION_PER_ATTEMPT *
        2 ** (attempt - 1),
      rateLimitWindowMs,
    );
  }

  if (!RETRYABLE_ERROR_PATTERN.test(getErrorMessage(error))) {
    return null;
  }

  const backoffMs = Math.min(
    INITIAL_RETRY_DELAY_MS * 2 ** (attempt - 1),
    MAX_RETRY_DELAY_MS,
  );
  const retryAfterMs = Math.min(
    parseRetryAfterMs(error) ?? 0,
    MAX_RETRY_DELAY_MS,
  );

  return Math.max(backoffMs, retryAfterMs);
};

// deadlineAt (epoch ms) keeps retries inside the logic function's timeout:
// a wait is shortened to end by then, and the error is rethrown when too
// little time is left for another attempt. isRetryable narrows the retried
// errors for calls that must not run twice.
export const executeWithRetry = async <TResult>(
  execute: () => TResult,
  {
    deadlineAt,
    isRetryable,
  }: { deadlineAt?: number; isRetryable?: (error: unknown) => boolean } = {},
): Promise<Awaited<TResult>> => {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await execute();
    } catch (error) {
      const retryDelayMs =
        isRetryable === undefined || isRetryable(error)
          ? getRetryDelayMs({ error, attempt })
          : null;

      if (attempt >= MAX_ATTEMPTS || retryDelayMs === null) {
        throw error;
      }

      const delayMs = Math.min(
        retryDelayMs + Math.random() * MAX_JITTER_MS,
        deadlineAt === undefined ? Infinity : deadlineAt - Date.now(),
      );

      if (delayMs < MIN_USEFUL_RETRY_DELAY_MS) {
        throw error;
      }

      await sleep(delayMs);
    }
  }
};
