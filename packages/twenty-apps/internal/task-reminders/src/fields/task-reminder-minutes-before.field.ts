import {
  defineField,
  FieldType,
  NumberDataType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { TASK_REMINDER_MINUTES_BEFORE_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: TASK_REMINDER_MINUTES_BEFORE_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task.universalIdentifier,
  name: 'reminderMinutesBefore',
  type: FieldType.NUMBER,
  label: 'Reminder (minutes before)',
  description:
    'How many minutes before the due time to remind the assignee. Empty means no reminder; new tasks get the default of their type.',
  icon: 'IconBell',
  isNullable: true,
  universalSettings: {
    decimals: 0,
    dataType: NumberDataType.INT,
    type: 'number',
  },
});
