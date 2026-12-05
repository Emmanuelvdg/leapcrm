import {
  defineLogicFunction,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/define';
import { type DatabaseEventPayload } from 'twenty-sdk/logic-function';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { TASK_REMINDER_TIME_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  clearReminderSentAtOnReminderTimeChange,
  type TaskReminderTimeFields,
} from 'src/utils/clear-reminder-sent-at';

const handler = async (
  event: DatabaseEventPayload<ObjectRecordUpdateEvent<TaskReminderTimeFields>>,
): Promise<object> => {
  const taskId = event.recordId;

  if (!taskId) {
    return { cleared: false };
  }

  const cleared = await clearReminderSentAtOnReminderTimeChange({
    client: new CoreApiClient(),
    taskId,
    before: event.properties.before ?? {},
    after: event.properties.after ?? {},
  });

  return { cleared };
};

// reminderSentAt, the only field written here, is not watched, so the write
// never retriggers this function.
export default defineLogicFunction({
  universalIdentifier:
    TASK_REMINDER_TIME_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'on-task-reminder-time-updated',
  description:
    'Re-arms the reminder of a task when its due time or reminder offset changes after the reminder was sent.',
  timeoutSeconds: 30,
  databaseEventTriggerSettings: {
    eventName: 'task.updated',
    updatedFields: ['dueAt', 'reminderMinutesBefore'],
  },
  handler,
});
