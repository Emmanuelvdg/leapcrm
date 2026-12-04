export const ACTIVITY_TYPE = {
  CALL: 'CALL',
  MEETING: 'MEETING',
  SITE_VISIT: 'SITE_VISIT',
  DEMO: 'DEMO',
  EMAIL: 'EMAIL',
  OTHER: 'OTHER',
} as const;

export const ACTIVITY_OUTCOME = {
  CONNECTED: 'CONNECTED',
  NO_ANSWER: 'NO_ANSWER',
  LEFT_VOICEMAIL: 'LEFT_VOICEMAIL',
  POSITIVE: 'POSITIVE',
  NEGATIVE: 'NEGATIVE',
  FOLLOW_UP_NEEDED: 'FOLLOW_UP_NEEDED',
} as const;

export const ACTIVITY_TYPES_ROUTE_PATH = '/activity-types';

export const SALES_ACTIVITY_OBJECT_NAME_SINGULAR = 'salesActivity';

// The widget lists the latest activities only; older ones stay reachable from
// the record's Sales activities relation and the object's views.
export const ACTIVITY_LIST_LIMIT = 50;
