import { type CoreApiClient } from 'twenty-client-sdk/core';

import {
  computeDefaultReminderOnCreate,
  computeDefaultReminderOnTypeChange,
  type TaskReminderFields,
} from 'src/utils/compute-default-reminder';
import { type ReminderMinutesByTaskType } from 'src/utils/reminder-settings';
import { updateTaskReminder } from 'src/utils/update-task-reminder';

type CurrentTaskReminderFields = {
  taskType: string | null;
  reminderMinutesBefore: number | null;
};

const fetchCurrentTaskReminderFields = async ({
  client,
  taskId,
}: {
  client: CoreApiClient;
  taskId: string;
}): Promise<CurrentTaskReminderFields | null> => {
  // The generated client only knows these fields once the app is installed.
  const selection: Record<string, unknown> = {
    id: true,
    taskType: true,
    reminderMinutesBefore: true,
  };
  const response = (await client.query({
    tasks: {
      __args: { filter: { id: { eq: taskId } }, first: 1 },
      edges: { node: selection },
    },
  } as Parameters<CoreApiClient['query']>[0])) as {
    tasks?: { edges: { node: Partial<CurrentTaskReminderFields> }[] };
  };
  const task = response.tasks?.edges[0]?.node;

  if (!task) {
    return null;
  }

  return {
    taskType: task.taskType || null,
    reminderMinutesBefore: task.reminderMinutesBefore ?? null,
  };
};

// Jobs can run late, so the event snapshot may be stale: decide from the
// task's current type and reminder, never overwriting one the rep set since.
export const syncTaskReminderOnTaskCreated = async ({
  client,
  taskId,
  reminderMinutesByTaskType,
}: {
  client: CoreApiClient;
  taskId: string;
  reminderMinutesByTaskType: ReminderMinutesByTaskType;
}): Promise<void> => {
  const current = await fetchCurrentTaskReminderFields({ client, taskId });

  if (!current) {
    return;
  }

  const data = computeDefaultReminderOnCreate({
    task: current,
    reminderMinutesByTaskType,
  });

  if (data) {
    await updateTaskReminder({ client, taskId, data });
  }
};

export const syncTaskReminderOnTaskTypeUpdated = async ({
  client,
  taskId,
  before,
  after,
  reminderMinutesByTaskType,
}: {
  client: CoreApiClient;
  taskId: string;
  before: TaskReminderFields;
  after: TaskReminderFields;
  reminderMinutesByTaskType: ReminderMinutesByTaskType;
}): Promise<void> => {
  const current = await fetchCurrentTaskReminderFields({ client, taskId });

  if (!current) {
    return;
  }

  const data = computeDefaultReminderOnTypeChange({
    before,
    after: { ...after, ...current },
    reminderMinutesByTaskType,
  });

  if (data) {
    await updateTaskReminder({ client, taskId, data });
  }
};
