import {
  defineView,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  ViewFilterOperand,
  ViewSortDirection,
} from 'twenty-sdk/define';

import { OPEN_LEAD_STATUSES } from 'src/constants/lead-status';
import {
  LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  NOT_CONTACTED_VIEW_AWAITING_FIRST_CONTACT_FILTER_UNIVERSAL_IDENTIFIER,
  NOT_CONTACTED_VIEW_CREATED_AT_FIELD_UNIVERSAL_IDENTIFIER,
  NOT_CONTACTED_VIEW_CREATED_AT_SORT_UNIVERSAL_IDENTIFIER,
  NOT_CONTACTED_VIEW_EMAILS_FIELD_UNIVERSAL_IDENTIFIER,
  NOT_CONTACTED_VIEW_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
  NOT_CONTACTED_VIEW_LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  NOT_CONTACTED_VIEW_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  NOT_CONTACTED_VIEW_OWNER_SORT_UNIVERSAL_IDENTIFIER,
  NOT_CONTACTED_VIEW_PHONES_FIELD_UNIVERSAL_IDENTIFIER,
  NOT_CONTACTED_VIEW_STATUS_FILTER_UNIVERSAL_IDENTIFIER,
  NOT_CONTACTED_VIEW_UNIVERSAL_IDENTIFIER,
  PERSON_AWAITING_FIRST_CONTACT_FIELD_UNIVERSAL_IDENTIFIER,
  PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

const personFields = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields;

// A view filter cannot read the app variable for the hour threshold, so the
// app keeps the Not contacted flag current and the view filters on it. Sorted
// by owner rather than grouped: see leads-no-active-task.view.ts.
export default defineView({
  universalIdentifier: NOT_CONTACTED_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'Not contacted',
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  icon: 'IconPhoneOff',
  position: 6,
  fields: [
    {
      universalIdentifier: NOT_CONTACTED_VIEW_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: personFields.name.universalIdentifier,
      position: 0,
      isVisible: true,
      size: 210,
    },
    {
      universalIdentifier:
        NOT_CONTACTED_VIEW_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
      position: 1,
      isVisible: true,
      size: 160,
    },
    {
      universalIdentifier:
        NOT_CONTACTED_VIEW_LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      position: 2,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier:
        NOT_CONTACTED_VIEW_CREATED_AT_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        personFields.createdAt.universalIdentifier,
      position: 3,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: NOT_CONTACTED_VIEW_EMAILS_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: personFields.emails.universalIdentifier,
      position: 4,
      isVisible: true,
      size: 200,
    },
    {
      universalIdentifier: NOT_CONTACTED_VIEW_PHONES_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: personFields.phones.universalIdentifier,
      position: 5,
      isVisible: true,
      size: 160,
    },
  ],
  filters: [
    {
      universalIdentifier:
        NOT_CONTACTED_VIEW_STATUS_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.IS,
      value: OPEN_LEAD_STATUSES,
    },
    {
      universalIdentifier:
        NOT_CONTACTED_VIEW_AWAITING_FIRST_CONTACT_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        PERSON_AWAITING_FIRST_CONTACT_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.IS,
      value: 'true',
    },
  ],
  sorts: [
    {
      universalIdentifier: NOT_CONTACTED_VIEW_OWNER_SORT_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
      direction: ViewSortDirection.ASC,
    },
    {
      universalIdentifier:
        NOT_CONTACTED_VIEW_CREATED_AT_SORT_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        personFields.createdAt.universalIdentifier,
      direction: ViewSortDirection.ASC,
    },
  ],
});
