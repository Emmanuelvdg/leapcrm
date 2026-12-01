import { type CoreApiClient } from 'twenty-client-sdk/core';

import { type TaskReminderUpdate } from 'src/utils/compute-default-reminder';

export const updateTaskReminder = async ({
  client,
  taskId,
  data,
}: {
  client: CoreApiClient;
  taskId: string;
  data: TaskReminderUpdate;
}): Promise<void> => {
  // The generated client only knows these fields once the app is installed.
  const taskData: Record<string, unknown> = { ...data };

  await client.mutation({
    updateTask: { __args: { id: taskId, data: taskData }, id: true },
  });
};
