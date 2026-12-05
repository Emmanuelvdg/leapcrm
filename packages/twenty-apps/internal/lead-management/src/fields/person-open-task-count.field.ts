import {
  defineField,
  FieldType,
  NumberDataType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { PERSON_OPEN_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: PERSON_OPEN_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  name: 'openTaskCount',
  type: FieldType.NUMBER,
  label: 'Open tasks',
  description:
    'Tasks linked to this lead that are not done. Kept up to date automatically.',
  icon: 'IconChecklist',
  isNullable: false,
  defaultValue: 0,
  isUIEditable: false,
  universalSettings: {
    dataType: NumberDataType.INT,
    decimals: 0,
    type: 'number',
  },
});
