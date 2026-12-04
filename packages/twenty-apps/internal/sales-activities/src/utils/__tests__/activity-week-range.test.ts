import { describe, expect, it } from 'vitest';

import {
  computeWeekRange,
  countActivitiesThisWeek,
  isWithinWeekRange,
} from 'src/utils/activity-week-range';

describe('computeWeekRange', () => {
  it('starts on the Monday before a mid-week day', () => {
    // Thursday 3 December 2026, afternoon
    const { start, end } = computeWeekRange(new Date(2026, 11, 3, 15, 30));

    expect(start).toEqual(new Date(2026, 10, 30));
    expect(end).toEqual(new Date(2026, 11, 7));
  });

  it('treats Sunday as the last day of a Monday week', () => {
    const { start } = computeWeekRange(new Date(2026, 11, 6, 23, 59));

    expect(start).toEqual(new Date(2026, 10, 30));
  });

  it('starts on Monday itself at midnight', () => {
    const { start } = computeWeekRange(new Date(2026, 10, 30, 0, 0));

    expect(start).toEqual(new Date(2026, 10, 30));
  });

  it('supports weeks that start on Sunday', () => {
    const { start, end } = computeWeekRange(
      new Date(2026, 11, 3, 12),
      'SUNDAY',
    );

    expect(start).toEqual(new Date(2026, 10, 29));
    expect(end).toEqual(new Date(2026, 11, 6));
  });

  it('crosses a year boundary', () => {
    // Friday 1 January 2027
    const { start } = computeWeekRange(new Date(2027, 0, 1, 9));

    expect(start).toEqual(new Date(2026, 11, 28));
  });
});

describe('isWithinWeekRange', () => {
  const weekRange = computeWeekRange(new Date(2026, 11, 3, 12));

  it('includes the start and excludes the end of the week', () => {
    expect(
      isWithinWeekRange(new Date(2026, 10, 30).toISOString(), weekRange),
    ).toBe(true);
    expect(
      isWithinWeekRange(new Date(2026, 11, 7).toISOString(), weekRange),
    ).toBe(false);
  });

  it('excludes missing and unreadable dates', () => {
    expect(isWithinWeekRange(null, weekRange)).toBe(false);
    expect(isWithinWeekRange('', weekRange)).toBe(false);
    expect(isWithinWeekRange('not a date', weekRange)).toBe(false);
  });
});

describe('countActivitiesThisWeek', () => {
  const weekRange = computeWeekRange(new Date(2026, 11, 3, 12));
  const thisWeek = new Date(2026, 11, 1, 9).toISOString();
  const lastWeek = new Date(2026, 10, 25, 9).toISOString();

  it('counts exactly when the list is not full', () => {
    expect(
      countActivitiesThisWeek([thisWeek, thisWeek, lastWeek], weekRange, 50),
    ).toEqual({ count: 2, mayHaveMore: false });
  });

  it('counts exactly when a full list already reaches last week', () => {
    expect(countActivitiesThisWeek([thisWeek, lastWeek], weekRange, 2)).toEqual(
      { count: 1, mayHaveMore: false },
    );
  });

  it('flags a lower bound when a full list ends inside this week', () => {
    expect(countActivitiesThisWeek([thisWeek, thisWeek], weekRange, 2)).toEqual(
      { count: 2, mayHaveMore: true },
    );
  });

  it('counts exactly when a full list ends with undated activities', () => {
    expect(countActivitiesThisWeek([thisWeek, null], weekRange, 2)).toEqual({
      count: 1,
      mayHaveMore: false,
    });
  });
});
