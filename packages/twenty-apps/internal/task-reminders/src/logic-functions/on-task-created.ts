import {
  defineLogicFunction,
  type ObjectRecordCreateEvent,
} from 'twenty-sdk/define';
import { type DatabaseEventPayload } from 'twenty-sdk/logic-function';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { TASK_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  computeDefaultReminderOnCreate,
  type TaskReminderFields,
} from 'src/utils/compute-default-reminder';
import { readReminderMinutesByTaskType } from 'src/utils/reminder-settings';

const handler = async (
  event: DatabaseEventPayload<ObjectRecordCreateEvent<TaskReminderFields>>,
): Promise<void> => {
  const taskId = event.properties.after?.id ?? event.recordId;

  if (!taskId) {
    return;
  }

  const data = computeDefaultReminderOnCreate({
    task: event.properties.after ?? {},
    reminderMinutesByTaskType: readReminderMinutesByTaskType(
      (name) => process.env[name],
    ),
  });

  if (!data) {
    return;
  }

  // The generated client only knows these fields once the app is installed.
  const taskData: Record<string, unknown> = { ...data };

  await new CoreApiClient().mutation({
    updateTask: { __args: { id: taskId, data: taskData }, id: true },
  });
};

export default defineLogicFunction({
  universalIdentifier: TASK_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'on-task-created',
  description:
    'Gives a new task without a reminder the default reminder offset of its type.',
  timeoutSeconds: 30,
  databaseEventTriggerSettings: {
    eventName: 'task.created',
  },
  handler,
});
