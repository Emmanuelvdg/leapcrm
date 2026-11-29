import {
  defineLogicFunction,
  type ObjectRecordCreateEvent,
} from 'twenty-sdk/define';
import { type DatabaseEventPayload } from 'twenty-sdk/logic-function';

import { TASK_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  computeDefaultReminderOnCreate,
  type TaskReminderFields,
} from 'src/utils/compute-default-reminder';
import { readReminderMinutesByTaskType } from 'src/utils/reminder-settings';
import { updateTaskReminder } from 'src/utils/update-task-reminder';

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

  await updateTaskReminder({ taskId, data });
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
