import { defineField, FieldType, RelationType } from 'twenty-sdk/define';

import {
  SALES_TEAM_OBJECT_UNIVERSAL_IDENTIFIER,
  SALES_TEAM_PARENT_TEAM_RELATION_UNIVERSAL_IDENTIFIER,
  SALES_TEAM_SUB_TEAMS_RELATION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: SALES_TEAM_SUB_TEAMS_RELATION_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: SALES_TEAM_OBJECT_UNIVERSAL_IDENTIFIER,
  type: FieldType.RELATION,
  name: 'subTeams',
  label: 'Sub-teams',
  icon: 'IconHierarchy3',
  relationTargetObjectMetadataUniversalIdentifier:
    SALES_TEAM_OBJECT_UNIVERSAL_IDENTIFIER,
  relationTargetFieldMetadataUniversalIdentifier:
    SALES_TEAM_PARENT_TEAM_RELATION_UNIVERSAL_IDENTIFIER,
  universalSettings: {
    relationType: RelationType.ONE_TO_MANY,
  },
});
