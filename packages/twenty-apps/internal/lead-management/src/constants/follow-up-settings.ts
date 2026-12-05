export const NOT_CONTACTED_AFTER_HOURS_VARIABLE_NAME =
  'NOT_CONTACTED_AFTER_HOURS';
export const DEFAULT_NOT_CONTACTED_AFTER_HOURS = 24;

export const DONE_TASK_STATUS = 'DONE';

// Hourly: picks up tasks whose due date just passed and leads that just
// crossed the "not contacted" threshold, which no database event signals.
export const HOURLY_FOLLOW_UP_REFRESH_CRON_PATTERN = '15 * * * *';
export const NIGHTLY_FOLLOW_UP_RECOMPUTE_CRON_PATTERN = '30 4 * * *';
