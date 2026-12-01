import {
  defineField,
  FieldType,
  OnDeleteAction,
  RelationType,
} from 'twenty-sdk/define';

import {
  SALES_TEAM_OBJECT_UNIVERSAL_IDENTIFIER,
  SALES_TEAM_PARENT_TEAM_RELATION_UNIVERSAL_IDENTIFIER,
  SALES_TEAM_SUB_TEAMS_RELATION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: SALES_TEAM_PARENT_TEAM_RELATION_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: SALES_TEAM_OBJECT_UNIVERSAL_IDENTIFIER,
  type: FieldType.RELATION,
  name: 'parentTeam',
  label: 'Parent team',
  description: 'Team this team rolls up to.',
  icon: 'IconHierarchy2',
  relationTargetObjectMetadataUniversalIdentifier:
    SALES_TEAM_OBJECT_UNIVERSAL_IDENTIFIER,
  relationTargetFieldMetadataUniversalIdentifier:
    SALES_TEAM_SUB_TEAMS_RELATION_UNIVERSAL_IDENTIFIER,
  universalSettings: {
    relationType: RelationType.MANY_TO_ONE,
    onDelete: OnDeleteAction.SET_NULL,
    joinColumnName: 'parentTeamId',
  },
});
