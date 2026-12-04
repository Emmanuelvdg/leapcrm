export type FirstDayOfWeek = 'MONDAY' | 'SUNDAY';

export type WeekRange = {
  start: Date;
  end: Date;
};

const JAVASCRIPT_DAY_INDEX: Record<FirstDayOfWeek, number> = {
  SUNDAY: 0,
  MONDAY: 1,
};

// Local time on purpose: "this week" means the rep's own calendar week, which
// is also how the view's relative date filter resolves it.
export const computeWeekRange = (
  now: Date,
  firstDayOfWeek: FirstDayOfWeek = 'MONDAY',
): WeekRange => {
  const daysSinceWeekStart =
    (now.getDay() - JAVASCRIPT_DAY_INDEX[firstDayOfWeek] + 7) % 7;

  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - daysSinceWeekStart,
  );
  const end = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate() + 7,
  );

  return { start, end };
};

export const isWithinWeekRange = (
  occurredAt: string | null,
  weekRange: WeekRange,
): boolean => {
  if (occurredAt === null || occurredAt === '') {
    return false;
  }

  const time = new Date(occurredAt).getTime();

  return (
    !Number.isNaN(time) &&
    time >= weekRange.start.getTime() &&
    time < weekRange.end.getTime()
  );
};

export type WeekActivityCount = {
  count: number;
  mayHaveMore: boolean;
};

// The list holds the newest `limit` activities by occurred time with undated
// ones last. When it is full and its last row is dated this week, rows past
// the cut-off can be this week too, so the count is only a lower bound.
export const countActivitiesThisWeek = (
  occurredAts: (string | null)[],
  weekRange: WeekRange,
  limit: number,
): WeekActivityCount => {
  const count = occurredAts.filter((occurredAt) =>
    isWithinWeekRange(occurredAt, weekRange),
  ).length;
  const lastOccurredAt = occurredAts[occurredAts.length - 1] ?? null;
  const lastTime =
    lastOccurredAt === null || lastOccurredAt === ''
      ? Number.NaN
      : new Date(lastOccurredAt).getTime();

  return {
    count,
    mayHaveMore:
      occurredAts.length >= limit &&
      !Number.isNaN(lastTime) &&
      lastTime >= weekRange.start.getTime(),
  };
};
