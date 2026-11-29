import {
  defineView,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  ViewFilterOperand,
  ViewSortDirection,
} from 'twenty-sdk/define';

import { OPEN_LEAD_STATUSES } from 'src/constants/lead-status';
import {
  LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
  UNASSIGNED_LEADS_VIEW_COMPANY_FIELD_UNIVERSAL_IDENTIFIER,
  UNASSIGNED_LEADS_VIEW_CREATED_AT_FIELD_UNIVERSAL_IDENTIFIER,
  UNASSIGNED_LEADS_VIEW_EMAILS_FIELD_UNIVERSAL_IDENTIFIER,
  UNASSIGNED_LEADS_VIEW_LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  UNASSIGNED_LEADS_VIEW_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  UNASSIGNED_LEADS_VIEW_OWNER_FILTER_UNIVERSAL_IDENTIFIER,
  UNASSIGNED_LEADS_VIEW_SORT_UNIVERSAL_IDENTIFIER,
  UNASSIGNED_LEADS_VIEW_STATUS_FILTER_UNIVERSAL_IDENTIFIER,
  UNASSIGNED_LEADS_VIEW_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

const personFields = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields;

export default defineView({
  universalIdentifier: UNASSIGNED_LEADS_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'Unassigned leads',
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  icon: 'IconTargetArrow',
  position: 3,
  fields: [
    {
      universalIdentifier:
        UNASSIGNED_LEADS_VIEW_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: personFields.name.universalIdentifier,
      position: 0,
      isVisible: true,
      size: 210,
    },
    {
      universalIdentifier:
        UNASSIGNED_LEADS_VIEW_LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      position: 1,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier:
        UNASSIGNED_LEADS_VIEW_EMAILS_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: personFields.emails.universalIdentifier,
      position: 2,
      isVisible: true,
      size: 200,
    },
    {
      universalIdentifier:
        UNASSIGNED_LEADS_VIEW_COMPANY_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        personFields.company.universalIdentifier,
      position: 3,
      isVisible: true,
      size: 170,
    },
    {
      universalIdentifier:
        UNASSIGNED_LEADS_VIEW_CREATED_AT_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        personFields.createdAt.universalIdentifier,
      position: 4,
      isVisible: true,
      size: 150,
    },
  ],
  // Closed leads (Unqualified, Converted) need no owner, so only open ones
  // are listed.
  filters: [
    {
      universalIdentifier:
        UNASSIGNED_LEADS_VIEW_OWNER_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.IS_EMPTY,
      value: '',
    },
    {
      universalIdentifier:
        UNASSIGNED_LEADS_VIEW_STATUS_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.IS,
      value: OPEN_LEAD_STATUSES,
    },
  ],
  sorts: [
    {
      universalIdentifier: UNASSIGNED_LEADS_VIEW_SORT_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        personFields.createdAt.universalIdentifier,
      direction: ViewSortDirection.DESC,
    },
  ],
});
