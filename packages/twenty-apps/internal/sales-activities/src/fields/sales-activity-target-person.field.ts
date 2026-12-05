import {
  defineField,
  FieldType,
  OnDeleteAction,
  RelationType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import {
  PERSON_SALES_ACTIVITIES_FIELD_UNIVERSAL_IDENTIFIER,
  SALES_ACTIVITY_OBJECT_UNIVERSAL_IDENTIFIER,
  SALES_ACTIVITY_TARGET_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  SALES_ACTIVITY_TARGET_MORPH_ID,
} from 'src/constants/universal-identifiers';

// Morph fields sharing a morph id form one polymorphic "Target" field; the
// server derives the GraphQL name and join column from target + object name.
export default defineField({
  universalIdentifier: SALES_ACTIVITY_TARGET_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: SALES_ACTIVITY_OBJECT_UNIVERSAL_IDENTIFIER,
  type: FieldType.MORPH_RELATION,
  name: 'targetPerson',
  label: 'Target',
  description: 'Person, company or deal the activity was with.',
  icon: 'IconTargetArrow',
  isNullable: true,
  morphId: SALES_ACTIVITY_TARGET_MORPH_ID,
  relationTargetObjectMetadataUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  relationTargetFieldMetadataUniversalIdentifier:
    PERSON_SALES_ACTIVITIES_FIELD_UNIVERSAL_IDENTIFIER,
  universalSettings: {
    relationType: RelationType.MANY_TO_ONE,
    onDelete: OnDeleteAction.SET_NULL,
    joinColumnName: 'targetPersonId',
  },
});
