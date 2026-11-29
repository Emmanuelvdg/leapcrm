import { TASK_TYPE, type TaskType } from 'src/constants/task-type';

export const REMINDER_MINUTES_VARIABLE_NAME_BY_TASK_TYPE: Record<
  TaskType,
  string
> = {
  [TASK_TYPE.CALL]: 'CALL_REMINDER_MINUTES_BEFORE',
  [TASK_TYPE.MEETING]: 'MEETING_REMINDER_MINUTES_BEFORE',
  [TASK_TYPE.FOLLOW_UP]: 'FOLLOW_UP_REMINDER_MINUTES_BEFORE',
  [TASK_TYPE.SITE_VISIT]: 'SITE_VISIT_REMINDER_MINUTES_BEFORE',
  [TASK_TYPE.TO_DO]: 'TO_DO_REMINDER_MINUTES_BEFORE',
};

// Null means no reminder by default: to-dos rarely need one, and an
// installer can still set an offset for them.
export const DEFAULT_REMINDER_MINUTES_BY_TASK_TYPE: Record<
  TaskType,
  number | null
> = {
  [TASK_TYPE.CALL]: 15,
  [TASK_TYPE.MEETING]: 30,
  [TASK_TYPE.FOLLOW_UP]: 15,
  [TASK_TYPE.SITE_VISIT]: 60,
  [TASK_TYPE.TO_DO]: null,
};
