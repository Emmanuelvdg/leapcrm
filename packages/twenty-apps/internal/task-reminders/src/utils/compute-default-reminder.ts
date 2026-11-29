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
  reminderMinutesBefore: number;
};

export const computeDefaultReminderOnCreate = ({
  task,
  reminderMinutesByTaskType,
}: {
  task: TaskReminderFields;
  reminderMinutesByTaskType: ReminderMinutesByTaskType;
}): TaskReminderUpdate | null => {
  if (
    task.reminderMinutesBefore !== null &&
    task.reminderMinutesBefore !== undefined
  ) {
    return null;
  }

  if (!isTaskType(task.taskType)) {
    return null;
  }

  const reminderMinutesBefore = reminderMinutesByTaskType[task.taskType];

  return reminderMinutesBefore === null ? null : { reminderMinutesBefore };
};
