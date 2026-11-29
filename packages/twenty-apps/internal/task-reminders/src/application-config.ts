import { defineApplication, FieldType } from 'twenty-sdk/define';

import {
  DEFAULT_REMINDER_MINUTES_BY_TASK_TYPE,
  REMINDER_MINUTES_VARIABLE_NAME_BY_TASK_TYPE,
} from 'src/constants/reminder-settings';
import { TASK_TYPE, type TaskType } from 'src/constants/task-type';
import {
  APP_DESCRIPTION,
  APP_DISPLAY_NAME,
  APPLICATION_UNIVERSAL_IDENTIFIER,
  CALL_REMINDER_VARIABLE_UNIVERSAL_IDENTIFIER,
  FOLLOW_UP_REMINDER_VARIABLE_UNIVERSAL_IDENTIFIER,
  MEETING_REMINDER_VARIABLE_UNIVERSAL_IDENTIFIER,
  SITE_VISIT_REMINDER_VARIABLE_UNIVERSAL_IDENTIFIER,
  TO_DO_REMINDER_VARIABLE_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

const reminderVariable = (
  taskType: TaskType,
  universalIdentifier: string,
  typeLabel: string,
) => ({
  [REMINDER_MINUTES_VARIABLE_NAME_BY_TASK_TYPE[taskType]]: {
    universalIdentifier,
    description: `Minutes before the due time to remind the assignee of a new ${typeLabel} task created without a reminder. Leave empty for no default reminder.`,
    type: FieldType.NUMBER as const,
    value: DEFAULT_REMINDER_MINUTES_BY_TASK_TYPE[taskType],
    isSecret: false as const,
  },
});

export default defineApplication({
  universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  author: 'clicksy.ai',
  category: 'Productivity',
  displayName: APP_DISPLAY_NAME,
  description: APP_DESCRIPTION,
  applicationVariables: {
    ...reminderVariable(
      TASK_TYPE.CALL,
      CALL_REMINDER_VARIABLE_UNIVERSAL_IDENTIFIER,
      'Call',
    ),
    ...reminderVariable(
      TASK_TYPE.MEETING,
      MEETING_REMINDER_VARIABLE_UNIVERSAL_IDENTIFIER,
      'Meeting',
    ),
    ...reminderVariable(
      TASK_TYPE.FOLLOW_UP,
      FOLLOW_UP_REMINDER_VARIABLE_UNIVERSAL_IDENTIFIER,
      'Follow-up',
    ),
    ...reminderVariable(
      TASK_TYPE.SITE_VISIT,
      SITE_VISIT_REMINDER_VARIABLE_UNIVERSAL_IDENTIFIER,
      'Site visit',
    ),
    ...reminderVariable(
      TASK_TYPE.TO_DO,
      TO_DO_REMINDER_VARIABLE_UNIVERSAL_IDENTIFIER,
      'To-do',
    ),
  },
});
