import {
  defineView,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  ViewFilterOperand,
  ViewType,
} from 'twenty-sdk/define';

import { LEAD_STATUS } from 'src/constants/lead-status';
import {
  LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  LEADS_BY_STATUS_VIEW_COMPANY_FIELD_UNIVERSAL_IDENTIFIER,
  LEADS_BY_STATUS_VIEW_EMAILS_FIELD_UNIVERSAL_IDENTIFIER,
  LEADS_BY_STATUS_VIEW_GROUP_UNIVERSAL_IDENTIFIERS,
  LEADS_BY_STATUS_VIEW_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
  LEADS_BY_STATUS_VIEW_LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  LEADS_BY_STATUS_VIEW_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  LEADS_BY_STATUS_VIEW_STATUS_FILTER_UNIVERSAL_IDENTIFIER,
  LEADS_BY_STATUS_VIEW_UNIVERSAL_IDENTIFIER,
  PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

const personFields = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields;

export default defineView({
  universalIdentifier: LEADS_BY_STATUS_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'Leads by status',
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  type: ViewType.KANBAN,
  icon: 'IconLayoutKanban',
  position: 2,
  mainGroupByFieldMetadataUniversalIdentifier:
    LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  fields: [
    {
      universalIdentifier: LEADS_BY_STATUS_VIEW_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: personFields.name.universalIdentifier,
      position: 0,
      isVisible: true,
      size: 200,
    },
    {
      universalIdentifier:
        LEADS_BY_STATUS_VIEW_LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      position: 1,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier:
        LEADS_BY_STATUS_VIEW_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
      position: 2,
      isVisible: true,
      size: 160,
    },
    {
      universalIdentifier:
        LEADS_BY_STATUS_VIEW_COMPANY_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        personFields.company.universalIdentifier,
      position: 3,
      isVisible: true,
      size: 170,
    },
    {
      universalIdentifier:
        LEADS_BY_STATUS_VIEW_EMAILS_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: personFields.emails.universalIdentifier,
      position: 4,
      isVisible: true,
      size: 200,
    },
  ],
  groups: Object.values(LEAD_STATUS).map((status, index) => ({
    universalIdentifier:
      LEADS_BY_STATUS_VIEW_GROUP_UNIVERSAL_IDENTIFIERS[index],
    fieldValue: status,
    position: index,
    isVisible: true,
  })),
  // People without a lead status are contacts, not leads.
  filters: [
    {
      universalIdentifier:
        LEADS_BY_STATUS_VIEW_STATUS_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.IS_NOT_EMPTY,
      value: '',
    },
  ],
});
