import { defineObject, FieldType } from 'twenty-sdk/define';

import {
  SALES_TEAM_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  SALES_TEAM_OBJECT_UNIVERSAL_IDENTIFIER,
  SALES_TEAM_REGION_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineObject({
  universalIdentifier: SALES_TEAM_OBJECT_UNIVERSAL_IDENTIFIER,
  nameSingular: 'salesTeam',
  namePlural: 'salesTeams',
  labelSingular: 'Sales team',
  labelPlural: 'Sales teams',
  description:
    'A sales team, with its parent team, manager and members. Teams nest to form the sales hierarchy.',
  icon: 'IconUsersGroup',
  labelIdentifierFieldMetadataUniversalIdentifier:
    SALES_TEAM_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  fields: [
    {
      universalIdentifier: SALES_TEAM_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.TEXT,
      name: 'name',
      label: 'Name',
      icon: 'IconAbc',
    },
    {
      universalIdentifier: SALES_TEAM_REGION_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.TEXT,
      name: 'region',
      label: 'Region / business unit',
      description: 'Territory or business unit the team covers.',
      icon: 'IconWorld',
      isNullable: true,
    },
  ],
});
