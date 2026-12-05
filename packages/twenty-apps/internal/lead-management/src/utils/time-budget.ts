const MAX_TIMEOUT_SAFETY_MARGIN_MS = 20_000;

// A logic function is killed at its timeoutSeconds, so work and retries stop
// a little earlier to let the request in flight and the result complete.
export const computeDeadlineAt = ({
  timeoutSeconds,
  startedAt = Date.now(),
}: {
  timeoutSeconds: number;
  startedAt?: number;
}): number => {
  const timeoutMs = timeoutSeconds * 1_000;

  return (
    startedAt +
    timeoutMs -
    Math.min(MAX_TIMEOUT_SAFETY_MARGIN_MS, timeoutMs / 6)
  );
};

export const hasTimeLeft = (deadlineAt: number | undefined): boolean =>
  deadlineAt === undefined || Date.now() < deadlineAt;
