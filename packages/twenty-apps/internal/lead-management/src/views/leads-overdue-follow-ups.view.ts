import {
  defineView,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  ViewFilterOperand,
  ViewSortDirection,
} from 'twenty-sdk/define';

import { OPEN_LEAD_STATUSES } from 'src/constants/lead-status';
import {
  LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  OVERDUE_FOLLOW_UPS_VIEW_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
  OVERDUE_FOLLOW_UPS_VIEW_LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  OVERDUE_FOLLOW_UPS_VIEW_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  OVERDUE_FOLLOW_UPS_VIEW_NEXT_TASK_DUE_AT_FIELD_UNIVERSAL_IDENTIFIER,
  OVERDUE_FOLLOW_UPS_VIEW_OPEN_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
  OVERDUE_FOLLOW_UPS_VIEW_OVERDUE_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
  OVERDUE_FOLLOW_UPS_VIEW_OVERDUE_TASK_COUNT_FILTER_UNIVERSAL_IDENTIFIER,
  OVERDUE_FOLLOW_UPS_VIEW_OVERDUE_TASK_COUNT_SORT_UNIVERSAL_IDENTIFIER,
  OVERDUE_FOLLOW_UPS_VIEW_OWNER_SORT_UNIVERSAL_IDENTIFIER,
  OVERDUE_FOLLOW_UPS_VIEW_STATUS_FILTER_UNIVERSAL_IDENTIFIER,
  OVERDUE_FOLLOW_UPS_VIEW_UNIVERSAL_IDENTIFIER,
  PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
  PERSON_NEXT_TASK_DUE_AT_FIELD_UNIVERSAL_IDENTIFIER,
  PERSON_OPEN_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
  PERSON_OVERDUE_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

const personFields = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields;

// Sorted by owner rather than grouped: see the note in
// leads-no-active-task.view.ts.
export default defineView({
  universalIdentifier: OVERDUE_FOLLOW_UPS_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'Overdue follow-ups',
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  icon: 'IconAlarm',
  position: 5,
  fields: [
    {
      universalIdentifier:
        OVERDUE_FOLLOW_UPS_VIEW_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: personFields.name.universalIdentifier,
      position: 0,
      isVisible: true,
      size: 210,
    },
    {
      universalIdentifier:
        OVERDUE_FOLLOW_UPS_VIEW_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
      position: 1,
      isVisible: true,
      size: 160,
    },
    {
      universalIdentifier:
        OVERDUE_FOLLOW_UPS_VIEW_LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      position: 2,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier:
        OVERDUE_FOLLOW_UPS_VIEW_OVERDUE_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        PERSON_OVERDUE_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
      position: 3,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier:
        OVERDUE_FOLLOW_UPS_VIEW_OPEN_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        PERSON_OPEN_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
      position: 4,
      isVisible: true,
      size: 120,
    },
    {
      universalIdentifier:
        OVERDUE_FOLLOW_UPS_VIEW_NEXT_TASK_DUE_AT_FIELD_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        PERSON_NEXT_TASK_DUE_AT_FIELD_UNIVERSAL_IDENTIFIER,
      position: 5,
      isVisible: true,
      size: 150,
    },
  ],
  filters: [
    {
      universalIdentifier:
        OVERDUE_FOLLOW_UPS_VIEW_STATUS_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.IS,
      value: OPEN_LEAD_STATUSES,
    },
    {
      universalIdentifier:
        OVERDUE_FOLLOW_UPS_VIEW_OVERDUE_TASK_COUNT_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        PERSON_OVERDUE_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
      value: '1',
    },
  ],
  sorts: [
    {
      universalIdentifier:
        OVERDUE_FOLLOW_UPS_VIEW_OWNER_SORT_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
      direction: ViewSortDirection.ASC,
    },
    {
      universalIdentifier:
        OVERDUE_FOLLOW_UPS_VIEW_OVERDUE_TASK_COUNT_SORT_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier:
        PERSON_OVERDUE_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
      direction: ViewSortDirection.DESC,
    },
  ],
});
