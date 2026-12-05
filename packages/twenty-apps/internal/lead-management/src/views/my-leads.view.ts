import {
  defineView,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  ViewFilterOperand,
  ViewSortDirection,
} from 'twenty-sdk/define';

import {
  LEAD_STATUS_CHANGED_AT_FIELD_UNIVERSAL_IDENTIFIER,
  LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  MY_LEADS_VIEW_COMPANY_FIELD_UNIVERSAL_IDENTIFIER,
  MY_LEADS_VIEW_EMAILS_FIELD_UNIVERSAL_IDENTIFIER,
  MY_LEADS_VIEW_LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  MY_LEADS_VIEW_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  MY_LEADS_VIEW_OWNER_FILTER_UNIVERSAL_IDENTIFIER,
  MY_LEADS_VIEW_PHONES_FIELD_UNIVERSAL_IDENTIFIER,
  MY_LEADS_VIEW_SORT_UNIVERSAL_IDENTIFIER,
  MY_LEADS_VIEW_STATUS_CHANGED_AT_FIELD_UNIVERSAL_IDENTIFIER,
  MY_LEADS_VIEW_UNIVERSAL_IDENTIFIER,
  PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

const personFields = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields;

export default defineView({
  universalIdentifier: MY_LEADS_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'My leads',
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  icon: 'IconUserCircle',
  position: 1,
  fields: [
    {
      universalIdentifier: MY_LEADS_VIEW_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: personFields.name.universalIdentifier,
      position: 0,
      isVisible: true,
      size: 210,
    },
    {
      universalIdentifier: MY_LEADS_VIEW_LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      position: 1,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier:
        MY_LEADS_VIEW_STATUS_CHANGED_AT_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        LEAD_STATUS_CHANGED_AT_FIELD_UNIVERSAL_IDENTIFIER,
      position: 2,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: MY_LEADS_VIEW_EMAILS_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: personFields.emails.universalIdentifier,
      position: 3,
      isVisible: true,
      size: 200,
    },
    {
      universalIdentifier: MY_LEADS_VIEW_PHONES_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: personFields.phones.universalIdentifier,
      position: 4,
      isVisible: true,
      size: 160,
    },
    {
      universalIdentifier: MY_LEADS_VIEW_COMPANY_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        personFields.company.universalIdentifier,
      position: 5,
      isVisible: true,
      size: 170,
    },
  ],
  filters: [
    {
      universalIdentifier: MY_LEADS_VIEW_OWNER_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.IS,
      value: JSON.stringify({
        isCurrentWorkspaceMemberSelected: true,
        selectedRecordIds: [],
      }),
    },
  ],
  sorts: [
    {
      universalIdentifier: MY_LEADS_VIEW_SORT_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        LEAD_STATUS_CHANGED_AT_FIELD_UNIVERSAL_IDENTIFIER,
      direction: ViewSortDirection.DESC,
    },
  ],
});
