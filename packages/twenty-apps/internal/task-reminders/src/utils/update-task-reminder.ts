import { type CoreApiClient } from 'twenty-client-sdk/core';

import { type TaskReminderUpdate } from 'src/utils/compute-default-reminder';

export type CurrentTaskReminderFields = {
  taskType: string | null;
  reminderMinutesBefore: number | null;
};

const equalsOrIsNull = (value: string | number | null) =>
  value === null ? { is: 'NULL' } : { eq: value };

// The read and the write are separate requests, so the write only matches
// while the task still has the type and reminder the decision was based on:
// a rep edit landing in between makes it a no-op instead of being overwritten.
export const updateTaskReminder = async ({
  client,
  taskId,
  expected,
  data,
}: {
  client: CoreApiClient;
  taskId: string;
  expected: CurrentTaskReminderFields;
  data: TaskReminderUpdate;
}): Promise<void> => {
  // The generated client only knows these fields once the app is installed.
  const taskData: Record<string, unknown> = { ...data };
  const filter: Record<string, unknown> = {
    id: { eq: taskId },
    taskType: equalsOrIsNull(expected.taskType),
    reminderMinutesBefore: equalsOrIsNull(expected.reminderMinutesBefore),
  };

  await client.mutation({
    updateTasks: { __args: { data: taskData, filter }, id: true },
  } as Parameters<CoreApiClient['mutation']>[0]);
};
