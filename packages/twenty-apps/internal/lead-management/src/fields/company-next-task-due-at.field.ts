import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { COMPANY_NEXT_TASK_DUE_AT_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: COMPANY_NEXT_TASK_DUE_AT_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company.universalIdentifier,
  name: 'nextTaskDueAt',
  type: FieldType.DATE_TIME,
  label: 'Next task due',
  description:
    'The earliest upcoming due date among open tasks linked to this company. Empty when no open task has a future due date.',
  icon: 'IconCalendarDue',
  isNullable: true,
  isUIEditable: false,
});
