import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { PERSON_AWAITING_FIRST_CONTACT_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: PERSON_AWAITING_FIRST_CONTACT_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  name: 'awaitingFirstContact',
  type: FieldType.BOOLEAN,
  label: 'Not contacted',
  description:
    'Set on leads with no contact yet (Last contact empty) that were created longer ago than the app setting allows. Refreshed every hour.',
  icon: 'IconPhoneOff',
  isNullable: false,
  defaultValue: false,
  isUIEditable: false,
});
