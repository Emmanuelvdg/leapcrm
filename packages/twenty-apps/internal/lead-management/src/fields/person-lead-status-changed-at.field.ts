import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { LEAD_STATUS_CHANGED_AT_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: LEAD_STATUS_CHANGED_AT_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  name: 'leadStatusChangedAt',
  type: FieldType.DATE_TIME,
  label: 'Lead status changed',
  description: 'When the lead status last changed.',
  icon: 'IconCalendarTime',
  isNullable: true,
  isUIEditable: false,
});
