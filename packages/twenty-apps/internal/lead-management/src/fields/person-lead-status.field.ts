import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { LEAD_STATUS } from 'src/constants/lead-status';
import {
  LEAD_STATUS_CONTACTED_OPTION_ID,
  LEAD_STATUS_CONVERTED_OPTION_ID,
  LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  LEAD_STATUS_NEW_OPTION_ID,
  LEAD_STATUS_NURTURE_OPTION_ID,
  LEAD_STATUS_QUALIFIED_OPTION_ID,
  LEAD_STATUS_UNQUALIFIED_OPTION_ID,
} from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  name: 'leadStatus',
  type: FieldType.SELECT,
  label: 'Lead status',
  description:
    'Where this lead stands. New people get New, except contacts created by email or calendar sync.',
  icon: 'IconProgressCheck',
  isNullable: true,
  options: [
    {
      id: LEAD_STATUS_NEW_OPTION_ID,
      value: LEAD_STATUS.NEW,
      label: 'New',
      color: 'blue',
      position: 0,
    },
    {
      id: LEAD_STATUS_CONTACTED_OPTION_ID,
      value: LEAD_STATUS.CONTACTED,
      label: 'Contacted',
      color: 'sky',
      position: 1,
    },
    {
      id: LEAD_STATUS_QUALIFIED_OPTION_ID,
      value: LEAD_STATUS.QUALIFIED,
      label: 'Qualified',
      color: 'green',
      position: 2,
    },
    {
      id: LEAD_STATUS_NURTURE_OPTION_ID,
      value: LEAD_STATUS.NURTURE,
      label: 'Nurture',
      color: 'yellow',
      position: 3,
    },
    {
      id: LEAD_STATUS_UNQUALIFIED_OPTION_ID,
      value: LEAD_STATUS.UNQUALIFIED,
      label: 'Unqualified',
      color: 'gray',
      position: 4,
    },
    {
      id: LEAD_STATUS_CONVERTED_OPTION_ID,
      value: LEAD_STATUS.CONVERTED,
      label: 'Converted',
      color: 'purple',
      position: 5,
    },
  ],
});
