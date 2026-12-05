import { describe, expect, it } from 'vitest';

import {
  getEndOfLocalDay,
  getLocalDateKey,
  resolveTimeZone,
} from 'src/utils/time-zone';

describe('resolveTimeZone', () => {
  it('uses the member time zone when it is a real one', () => {
    expect(
      resolveTimeZone({
        memberTimeZone: 'Asia/Kolkata',
        fallbackTimeZone: 'UTC',
      }),
    ).toBe('Asia/Kolkata');
  });

  it('falls back for system, empty or unknown time zones', () => {
    for (const memberTimeZone of ['system', '', null, 'Mars/Olympus']) {
      expect(
        resolveTimeZone({ memberTimeZone, fallbackTimeZone: 'Asia/Dubai' }),
      ).toBe('Asia/Dubai');
    }
  });

  it('uses UTC when the fallback itself is invalid', () => {
    expect(
      resolveTimeZone({ memberTimeZone: 'system', fallbackTimeZone: 'nope' }),
    ).toBe('UTC');
  });
});

describe('getLocalDateKey', () => {
  it('is the calendar date in the time zone', () => {
    const date = new Date('2026-12-05T20:00:00.000Z');

    expect(getLocalDateKey(date, 'Asia/Kolkata')).toBe('2026-12-06');
    expect(getLocalDateKey(date, 'America/New_York')).toBe('2026-12-05');
  });
});

describe('getEndOfLocalDay', () => {
  it('is the next local midnight', () => {
    expect(
      getEndOfLocalDay(
        new Date('2026-12-05T02:30:00.000Z'),
        'Asia/Kolkata',
      ).toISOString(),
    ).toBe('2026-12-05T18:30:00.000Z');
  });

  it('accounts for a daylight-saving change during the day', () => {
    // New York moves its clocks forward on 8 March 2026.
    expect(
      getEndOfLocalDay(
        new Date('2026-03-07T15:00:00.000Z'),
        'America/New_York',
      ).toISOString(),
    ).toBe('2026-03-08T05:00:00.000Z');
    expect(
      getEndOfLocalDay(
        new Date('2026-03-08T15:00:00.000Z'),
        'America/New_York',
      ).toISOString(),
    ).toBe('2026-03-09T04:00:00.000Z');
  });
});
