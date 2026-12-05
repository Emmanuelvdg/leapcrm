const isValidTimeZone = (timeZone: string): boolean => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });

    return true;
  } catch {
    return false;
  }
};

// Members on "system" follow their browser, which a server-side job cannot
// see, so they get the workspace fallback.
export const resolveTimeZone = ({
  memberTimeZone,
  fallbackTimeZone,
}: {
  memberTimeZone: string | null | undefined;
  fallbackTimeZone: string;
}): string => {
  const trimmed = (memberTimeZone ?? '').trim();

  if (trimmed !== '' && trimmed !== 'system' && isValidTimeZone(trimmed)) {
    return trimmed;
  }

  return isValidTimeZone(fallbackTimeZone) ? fallbackTimeZone : 'UTC';
};

type LocalDateTimeParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

const getLocalDateTimeParts = (
  date: Date,
  timeZone: string,
): LocalDateTimeParts => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);

  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour: read('hour'),
    minute: read('minute'),
    second: read('second'),
  };
};

export const getLocalHour = (date: Date, timeZone: string): number =>
  getLocalDateTimeParts(date, timeZone).hour;

// YYYY-MM-DD in the given time zone, used to send one digest per local day.
export const getLocalDateKey = (date: Date, timeZone: string): string => {
  const { year, month, day } = getLocalDateTimeParts(date, timeZone);

  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

const getTimeZoneOffsetMs = (date: Date, timeZone: string): number => {
  const parts = getLocalDateTimeParts(date, timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );

  return asUtc - Math.floor(date.getTime() / 1_000) * 1_000;
};

// The instant the local day after `date` starts. Computed from the offset at
// that midnight, so days that start or end a daylight-saving shift are right.
export const getEndOfLocalDay = (date: Date, timeZone: string): Date => {
  const { year, month, day } = getLocalDateTimeParts(date, timeZone);
  const nextMidnightAsUtc = Date.UTC(year, month - 1, day + 1);
  const firstGuess = new Date(
    nextMidnightAsUtc -
      getTimeZoneOffsetMs(new Date(nextMidnightAsUtc), timeZone),
  );

  return new Date(
    nextMidnightAsUtc - getTimeZoneOffsetMs(firstGuess, timeZone),
  );
};

export const formatDateTime = ({
  date,
  timeZone,
  locale,
}: {
  date: Date;
  timeZone: string;
  locale?: string | null;
}): string => {
  const options: Intl.DateTimeFormatOptions = {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  };

  try {
    return new Intl.DateTimeFormat(locale || 'en-US', options).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-US', options).format(date);
  }
};
