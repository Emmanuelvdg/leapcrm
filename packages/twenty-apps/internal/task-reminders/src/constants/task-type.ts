export const TASK_TYPE = {
  CALL: 'CALL',
  MEETING: 'MEETING',
  FOLLOW_UP: 'FOLLOW_UP',
  SITE_VISIT: 'SITE_VISIT',
  TO_DO: 'TO_DO',
} as const;

export type TaskType = (typeof TASK_TYPE)[keyof typeof TASK_TYPE];

export const APPOINTMENT_TASK_TYPES: TaskType[] = [
  TASK_TYPE.MEETING,
  TASK_TYPE.SITE_VISIT,
];

export const TASK_STATUS_DONE = 'DONE';
