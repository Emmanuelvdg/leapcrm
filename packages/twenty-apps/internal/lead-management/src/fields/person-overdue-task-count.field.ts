import {
  defineField,
  FieldType,
  NumberDataType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { PERSON_OVERDUE_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: PERSON_OVERDUE_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  name: 'overdueTaskCount',
  type: FieldType.NUMBER,
  label: 'Overdue tasks',
  description:
    'Open tasks linked to this lead whose due date has passed. Kept up to date automatically.',
  icon: 'IconAlarm',
  isNullable: false,
  defaultValue: 0,
  isUIEditable: false,
  universalSettings: {
    dataType: NumberDataType.INT,
    decimals: 0,
    type: 'number',
  },
});
