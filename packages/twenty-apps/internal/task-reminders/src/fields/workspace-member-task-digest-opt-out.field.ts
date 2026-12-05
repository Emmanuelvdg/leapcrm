import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { WORKSPACE_MEMBER_TASK_DIGEST_OPT_OUT_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier:
    WORKSPACE_MEMBER_TASK_DIGEST_OPT_OUT_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workspaceMember.universalIdentifier,
  type: FieldType.BOOLEAN,
  name: 'taskDigestOptOut',
  label: 'No daily task digest',
  description:
    'Ticked when this member does not want the daily email of their tasks due today and overdue. Members change it from the link in the digest.',
  icon: 'IconMailOff',
  defaultValue: false,
});
