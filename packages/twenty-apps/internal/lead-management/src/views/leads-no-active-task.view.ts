import {
  defineView,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  ViewFilterOperand,
  ViewSortDirection,
} from 'twenty-sdk/define';

import { OPEN_LEAD_STATUSES } from 'src/constants/lead-status';
import {
  LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  NO_ACTIVE_TASK_VIEW_CREATED_AT_FIELD_UNIVERSAL_IDENTIFIER,
  NO_ACTIVE_TASK_VIEW_CREATED_AT_SORT_UNIVERSAL_IDENTIFIER,
  NO_ACTIVE_TASK_VIEW_EMAILS_FIELD_UNIVERSAL_IDENTIFIER,
  NO_ACTIVE_TASK_VIEW_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
  NO_ACTIVE_TASK_VIEW_LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  NO_ACTIVE_TASK_VIEW_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  NO_ACTIVE_TASK_VIEW_OPEN_TASK_COUNT_FILTER_UNIVERSAL_IDENTIFIER,
  NO_ACTIVE_TASK_VIEW_OWNER_SORT_UNIVERSAL_IDENTIFIER,
  NO_ACTIVE_TASK_VIEW_STATUS_FILTER_UNIVERSAL_IDENTIFIER,
  NO_ACTIVE_TASK_VIEW_UNIVERSAL_IDENTIFIER,
  PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
  PERSON_OPEN_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

const personFields = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields;

// Grouping by Lead owner cannot be predefined: groups on a relation are
// stored per related record id, which differs in every workspace. The view
// is sorted by owner instead (see README to add the grouping).
export default defineView({
  universalIdentifier: NO_ACTIVE_TASK_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'No active task',
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  icon: 'IconChecklist',
  position: 4,
  fields: [
    {
      universalIdentifier: NO_ACTIVE_TASK_VIEW_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: personFields.name.universalIdentifier,
      position: 0,
      isVisible: true,
      size: 210,
    },
    {
      universalIdentifier:
        NO_ACTIVE_TASK_VIEW_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
      position: 1,
      isVisible: true,
      size: 160,
    },
    {
      universalIdentifier:
        NO_ACTIVE_TASK_VIEW_LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      position: 2,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier:
        NO_ACTIVE_TASK_VIEW_EMAILS_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: personFields.emails.universalIdentifier,
      position: 3,
      isVisible: true,
      size: 200,
    },
    {
      universalIdentifier:
        NO_ACTIVE_TASK_VIEW_CREATED_AT_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        personFields.createdAt.universalIdentifier,
      position: 4,
      isVisible: true,
      size: 150,
    },
  ],
  filters: [
    {
      universalIdentifier:
        NO_ACTIVE_TASK_VIEW_STATUS_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.IS,
      value: OPEN_LEAD_STATUSES,
    },
    {
      universalIdentifier:
        NO_ACTIVE_TASK_VIEW_OPEN_TASK_COUNT_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        PERSON_OPEN_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.IS,
      value: '0',
    },
  ],
  sorts: [
    {
      universalIdentifier: NO_ACTIVE_TASK_VIEW_OWNER_SORT_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
      direction: ViewSortDirection.ASC,
    },
    {
      universalIdentifier:
        NO_ACTIVE_TASK_VIEW_CREATED_AT_SORT_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        personFields.createdAt.universalIdentifier,
      direction: ViewSortDirection.ASC,
    },
  ],
});
