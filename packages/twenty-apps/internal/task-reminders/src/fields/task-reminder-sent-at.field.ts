import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { TASK_REMINDER_SENT_AT_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: TASK_REMINDER_SENT_AT_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task.universalIdentifier,
  name: 'reminderSentAt',
  type: FieldType.DATE_TIME,
  label: 'Reminder sent',
  description:
    'When the reminder email went to the assignee. Cleared when the due time or the reminder changes, so the new reminder is sent.',
  icon: 'IconBellCheck',
  isNullable: true,
  isUIEditable: false,
});
