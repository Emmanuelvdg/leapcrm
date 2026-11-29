import {
  defineView,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  ViewFilterOperand,
  ViewSortDirection,
  ViewType,
} from 'twenty-sdk/define';

import { APPOINTMENT_TASK_TYPES } from 'src/constants/task-type';
import {
  APPOINTMENTS_VIEW_ASSIGNEE_FIELD_UNIVERSAL_IDENTIFIER,
  APPOINTMENTS_VIEW_DUE_AT_FIELD_UNIVERSAL_IDENTIFIER,
  APPOINTMENTS_VIEW_ENDS_AT_FIELD_UNIVERSAL_IDENTIFIER,
  APPOINTMENTS_VIEW_SORT_UNIVERSAL_IDENTIFIER,
  APPOINTMENTS_VIEW_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  APPOINTMENTS_VIEW_STATUS_FILTER_UNIVERSAL_IDENTIFIER,
  APPOINTMENTS_VIEW_TASK_TARGETS_FIELD_UNIVERSAL_IDENTIFIER,
  APPOINTMENTS_VIEW_TASK_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
  APPOINTMENTS_VIEW_TASK_TYPE_FILTER_UNIVERSAL_IDENTIFIER,
  APPOINTMENTS_VIEW_TITLE_FIELD_UNIVERSAL_IDENTIFIER,
  APPOINTMENTS_VIEW_UNIVERSAL_IDENTIFIER,
  TASK_ENDS_AT_FIELD_UNIVERSAL_IDENTIFIER,
  TASK_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { taskViewColumn } from 'src/utils/task-view-column';
import { NOT_DONE_STATUS_FILTER_VALUE } from 'src/utils/task-view-filter-values';

const taskFields = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task.fields;

export default defineView({
  universalIdentifier: APPOINTMENTS_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'Appointments',
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task.universalIdentifier,
  type: ViewType.TABLE,
  icon: 'IconCalendarTime',
  position: 3,
  fields: [
    taskViewColumn(
      APPOINTMENTS_VIEW_TITLE_FIELD_UNIVERSAL_IDENTIFIER,
      taskFields.title.universalIdentifier,
      0,
      240,
    ),
    taskViewColumn(
      APPOINTMENTS_VIEW_TASK_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
      TASK_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
      1,
      120,
    ),
    taskViewColumn(
      APPOINTMENTS_VIEW_DUE_AT_FIELD_UNIVERSAL_IDENTIFIER,
      taskFields.dueAt.universalIdentifier,
      2,
      160,
    ),
    taskViewColumn(
      APPOINTMENTS_VIEW_ENDS_AT_FIELD_UNIVERSAL_IDENTIFIER,
      TASK_ENDS_AT_FIELD_UNIVERSAL_IDENTIFIER,
      3,
      160,
    ),
    taskViewColumn(
      APPOINTMENTS_VIEW_ASSIGNEE_FIELD_UNIVERSAL_IDENTIFIER,
      taskFields.assignee.universalIdentifier,
      4,
      160,
    ),
    taskViewColumn(
      APPOINTMENTS_VIEW_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      taskFields.status.universalIdentifier,
      5,
      120,
    ),
    taskViewColumn(
      APPOINTMENTS_VIEW_TASK_TARGETS_FIELD_UNIVERSAL_IDENTIFIER,
      taskFields.taskTargets.universalIdentifier,
      6,
      220,
    ),
  ],
  filters: [
    {
      universalIdentifier:
        APPOINTMENTS_VIEW_TASK_TYPE_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: TASK_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.IS,
      value: APPOINTMENT_TASK_TYPES,
    },
    {
      universalIdentifier: APPOINTMENTS_VIEW_STATUS_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: taskFields.status.universalIdentifier,
      operand: ViewFilterOperand.IS_NOT,
      value: NOT_DONE_STATUS_FILTER_VALUE,
    },
  ],
  sorts: [
    {
      universalIdentifier: APPOINTMENTS_VIEW_SORT_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: taskFields.dueAt.universalIdentifier,
      direction: ViewSortDirection.ASC,
    },
  ],
});
