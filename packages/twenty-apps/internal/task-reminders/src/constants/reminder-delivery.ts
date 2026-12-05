export const DUE_REMINDERS_CRON_PATTERN = '*/5 * * * *';
// Hourly so each rep gets the digest at the configured hour of their own
// time zone.
export const DAILY_DIGEST_CRON_PATTERN = '0 * * * *';

// A run that was skipped or late still catches reminders from the last hour;
// anything older is dropped rather than sent long after it was useful, so a
// worker outage or a fresh install does not flood inboxes.
export const REMINDER_LOOKBACK_MINUTES = 60;
// Bounds the due-date window each run reads. Reminders set further ahead
// than this are not sent.
export const MAX_REMINDER_MINUTES_BEFORE = 7 * 24 * 60;

export const SEND_REMINDER_EMAILS_VARIABLE_NAME = 'SEND_REMINDER_EMAILS';
export const SEND_DAILY_DIGEST_VARIABLE_NAME = 'SEND_DAILY_DIGEST';
export const DIGEST_HOUR_VARIABLE_NAME = 'DIGEST_HOUR';
export const DEFAULT_TIME_ZONE_VARIABLE_NAME = 'DEFAULT_TIME_ZONE';

export const DEFAULT_DIGEST_HOUR = 8;
export const DEFAULT_TIME_ZONE = 'UTC';
// A digest missed at its hour (skipped run, outage) is still sent during the
// next few hours, but not in the evening.
export const DIGEST_CATCH_UP_HOURS = 3;
// Keeps the digest readable; the rest are one click away in the views.
export const MAX_DIGEST_TASKS_PER_SECTION = 25;

export const DIGEST_SENT_DATES_KEY = 'digest-sent-dates';
export const DIGEST_PREFERENCE_SECRET_KEY = 'digest-preference-secret';
export const DIGEST_PREFERENCE_ROUTE_PATH = '/task-reminders/digest-preference';
export const UPDATE_DIGEST_PREFERENCE_ROUTE_PATH =
  '/task-reminders/digest-preference/update';

export const PUBLIC_ROUTE_FORWARDED_HEADERS = ['accept', 'content-type'];
