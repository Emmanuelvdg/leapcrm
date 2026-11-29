import {
  defineLogicFunction,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/define';
import { type DatabaseEventPayload } from 'twenty-sdk/logic-function';

import { TASK_TYPE_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  computeDefaultReminderOnTypeChange,
  type TaskReminderFields,
} from 'src/utils/compute-default-reminder';
import { readReminderMinutesByTaskType } from 'src/utils/reminder-settings';
import { updateTaskReminder } from 'src/utils/update-task-reminder';

const handler = async (
  event: DatabaseEventPayload<ObjectRecordUpdateEvent<TaskReminderFields>>,
): Promise<void> => {
  const taskId = event.properties.after?.id ?? event.recordId;

  if (!taskId) {
    return;
  }

  const data = computeDefaultReminderOnTypeChange({
    before: event.properties.before ?? {},
    after: event.properties.after ?? {},
    reminderMinutesByTaskType: readReminderMinutesByTaskType(
      (name) => process.env[name],
    ),
  });

  if (!data) {
    return;
  }

  await updateTaskReminder({ taskId, data });
};

// Only taskType is watched: the reminder this function writes back is not in
// the list, so its own update never retriggers it.
export default defineLogicFunction({
  universalIdentifier: TASK_TYPE_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'on-task-type-updated',
  description:
    'Moves a task to the default reminder offset of its new type when its type changes, unless the rep set the reminder themselves.',
  timeoutSeconds: 30,
  databaseEventTriggerSettings: {
    eventName: 'task.updated',
    updatedFields: ['taskType'],
  },
  handler,
});
