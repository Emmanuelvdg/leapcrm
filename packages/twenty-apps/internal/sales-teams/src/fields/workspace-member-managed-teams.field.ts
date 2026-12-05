import {
  defineField,
  FieldType,
  RelationType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import {
  SALES_TEAM_MANAGER_RELATION_UNIVERSAL_IDENTIFIER,
  SALES_TEAM_OBJECT_UNIVERSAL_IDENTIFIER,
  WORKSPACE_MEMBER_MANAGED_TEAMS_RELATION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier:
    WORKSPACE_MEMBER_MANAGED_TEAMS_RELATION_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workspaceMember.universalIdentifier,
  type: FieldType.RELATION,
  name: 'managedTeams',
  label: 'Teams managed',
  icon: 'IconUsersGroup',
  relationTargetObjectMetadataUniversalIdentifier:
    SALES_TEAM_OBJECT_UNIVERSAL_IDENTIFIER,
  relationTargetFieldMetadataUniversalIdentifier:
    SALES_TEAM_MANAGER_RELATION_UNIVERSAL_IDENTIFIER,
  universalSettings: {
    relationType: RelationType.ONE_TO_MANY,
  },
});
