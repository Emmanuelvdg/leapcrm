import {
  isTaskType,
  type ReminderMinutesByTaskType,
} from 'src/utils/reminder-settings';

export type TaskReminderFields = {
  id?: string | null;
  taskType?: string | null;
  reminderMinutesBefore?: number | null;
};

export type TaskReminderUpdate = {
  reminderMinutesBefore: number | null;
};

const getReminder = (task: TaskReminderFields): number | null =>
  task.reminderMinutesBefore ?? null;

const getDefaultReminder = (
  taskType: string | null | undefined,
  reminderMinutesByTaskType: ReminderMinutesByTaskType,
): number | null =>
  isTaskType(taskType) ? reminderMinutesByTaskType[taskType] : null;

export const computeDefaultReminderOnCreate = ({
  task,
  reminderMinutesByTaskType,
}: {
  task: TaskReminderFields;
  reminderMinutesByTaskType: ReminderMinutesByTaskType;
}): TaskReminderUpdate | null => {
  if (getReminder(task) !== null) {
    return null;
  }

  const reminderMinutesBefore = getDefaultReminder(
    task.taskType,
    reminderMinutesByTaskType,
  );

  return reminderMinutesBefore === null ? null : { reminderMinutesBefore };
};

// The front saves a new task before the rep picks its type, so the type's
// default has to follow later type changes. A reminder that still holds the
// previous type's default was filled in by this app, so it follows too; any
// other reminder is the rep's own and stays.
export const computeDefaultReminderOnTypeChange = ({
  before,
  after,
  reminderMinutesByTaskType,
}: {
  before: TaskReminderFields;
  after: TaskReminderFields;
  reminderMinutesByTaskType: ReminderMinutesByTaskType;
}): TaskReminderUpdate | null => {
  if (before.taskType === after.taskType) {
    return null;
  }

  const currentReminder = getReminder(after);

  if (getReminder(before) !== currentReminder) {
    return null;
  }

  const previousDefault = getDefaultReminder(
    before.taskType,
    reminderMinutesByTaskType,
  );
  const isUnsetOrPreviousDefault =
    currentReminder === null || currentReminder === previousDefault;

  if (!isUnsetOrPreviousDefault) {
    return null;
  }

  const reminderMinutesBefore = getDefaultReminder(
    after.taskType,
    reminderMinutesByTaskType,
  );

  return reminderMinutesBefore === currentReminder
    ? null
    : { reminderMinutesBefore };
};
