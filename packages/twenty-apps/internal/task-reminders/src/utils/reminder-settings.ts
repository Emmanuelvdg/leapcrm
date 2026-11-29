import {
  DEFAULT_REMINDER_MINUTES_BY_TASK_TYPE,
  REMINDER_MINUTES_VARIABLE_NAME_BY_TASK_TYPE,
} from 'src/constants/reminder-settings';
import { TASK_TYPE, type TaskType } from 'src/constants/task-type';

export type ReminderMinutesByTaskType = Record<TaskType, number | null>;

const TASK_TYPES = Object.values(TASK_TYPE);

// An emptied variable means "no default reminder" for that type; a variable
// the server did not pass at all falls back to the built-in default.
const parseReminderMinutes = (
  value: string | undefined,
  fallback: number | null,
): number | null => {
  if (value === undefined) {
    return fallback;
  }

  const trimmed = value.trim();

  if (trimmed === '') {
    return null;
  }

  const minutes = Number(trimmed);

  return Number.isFinite(minutes) && minutes >= 0 ? Math.round(minutes) : null;
};

export const readReminderMinutesByTaskType = (
  read: (name: string) => string | undefined,
): ReminderMinutesByTaskType =>
  Object.fromEntries(
    TASK_TYPES.map((taskType) => [
      taskType,
      parseReminderMinutes(
        read(REMINDER_MINUTES_VARIABLE_NAME_BY_TASK_TYPE[taskType]),
        DEFAULT_REMINDER_MINUTES_BY_TASK_TYPE[taskType],
      ),
    ]),
  ) as ReminderMinutesByTaskType;

export const isTaskType = (value: unknown): value is TaskType =>
  TASK_TYPES.some((taskType) => taskType === value);
