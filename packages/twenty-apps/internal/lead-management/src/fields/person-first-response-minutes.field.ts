import {
  defineField,
  FieldType,
  NumberDataType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { PERSON_FIRST_RESPONSE_MINUTES_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: PERSON_FIRST_RESPONSE_MINUTES_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  name: 'firstResponseMinutes',
  type: FieldType.NUMBER,
  label: 'First response (min)',
  description:
    'Minutes from when this person was created to the first outbound email, meeting or WhatsApp message, taken from Last outbound. Empty until your team first reaches out.',
  icon: 'IconStopwatch',
  isNullable: true,
  isUIEditable: false,
  universalSettings: {
    dataType: NumberDataType.INT,
    decimals: 0,
    type: 'number',
  },
});
