import {
  defineView,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
  ViewSortDirection,
  ViewType,
} from 'twenty-sdk/define';

import {
  MY_AGENDA_VIEW_ASSIGNEE_FILTER_UNIVERSAL_IDENTIFIER,
  MY_AGENDA_VIEW_DUE_AT_FIELD_UNIVERSAL_IDENTIFIER,
  MY_AGENDA_VIEW_DUE_DATE_FILTER_GROUP_UNIVERSAL_IDENTIFIER,
  MY_AGENDA_VIEW_DUE_TODAY_FILTER_UNIVERSAL_IDENTIFIER,
  MY_AGENDA_VIEW_DUE_TOMORROW_FILTER_UNIVERSAL_IDENTIFIER,
  MY_AGENDA_VIEW_ENDS_AT_FIELD_UNIVERSAL_IDENTIFIER,
  MY_AGENDA_VIEW_SORT_UNIVERSAL_IDENTIFIER,
  MY_AGENDA_VIEW_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  MY_AGENDA_VIEW_STATUS_FILTER_UNIVERSAL_IDENTIFIER,
  MY_AGENDA_VIEW_TASK_TARGETS_FIELD_UNIVERSAL_IDENTIFIER,
  MY_AGENDA_VIEW_TASK_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
  MY_AGENDA_VIEW_TITLE_FIELD_UNIVERSAL_IDENTIFIER,
  MY_AGENDA_VIEW_UNIVERSAL_IDENTIFIER,
  TASK_ENDS_AT_FIELD_UNIVERSAL_IDENTIFIER,
  TASK_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { taskViewColumn } from 'src/utils/task-view-column';
import {
  ASSIGNEE_IS_ME_FILTER_VALUE,
  NOT_DONE_STATUS_FILTER_VALUE,
  TOMORROW_RELATIVE_DATE_FILTER_VALUE,
} from 'src/utils/task-view-filter-values';

const taskFields = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task.fields;

// Filters outside a group are ANDed with the group, so this reads as
// "mine, not done, and due today or tomorrow".
export default defineView({
  universalIdentifier: MY_AGENDA_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'My agenda',
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task.universalIdentifier,
  type: ViewType.TABLE,
  icon: 'IconCalendarEvent',
  position: 1,
  fields: [
    taskViewColumn(
      MY_AGENDA_VIEW_TITLE_FIELD_UNIVERSAL_IDENTIFIER,
      taskFields.title.universalIdentifier,
      0,
      240,
    ),
    taskViewColumn(
      MY_AGENDA_VIEW_TASK_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
      TASK_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
      1,
      120,
    ),
    taskViewColumn(
      MY_AGENDA_VIEW_DUE_AT_FIELD_UNIVERSAL_IDENTIFIER,
      taskFields.dueAt.universalIdentifier,
      2,
      160,
    ),
    taskViewColumn(
      MY_AGENDA_VIEW_ENDS_AT_FIELD_UNIVERSAL_IDENTIFIER,
      TASK_ENDS_AT_FIELD_UNIVERSAL_IDENTIFIER,
      3,
      160,
    ),
    taskViewColumn(
      MY_AGENDA_VIEW_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      taskFields.status.universalIdentifier,
      4,
      120,
    ),
    taskViewColumn(
      MY_AGENDA_VIEW_TASK_TARGETS_FIELD_UNIVERSAL_IDENTIFIER,
      taskFields.taskTargets.universalIdentifier,
      5,
      220,
    ),
  ],
  filterGroups: [
    {
      universalIdentifier:
        MY_AGENDA_VIEW_DUE_DATE_FILTER_GROUP_UNIVERSAL_IDENTIFIER,
      logicalOperator: ViewFilterGroupLogicalOperator.OR,
    },
  ],
  filters: [
    {
      universalIdentifier: MY_AGENDA_VIEW_ASSIGNEE_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: taskFields.assignee.universalIdentifier,
      operand: ViewFilterOperand.IS,
      value: ASSIGNEE_IS_ME_FILTER_VALUE,
    },
    {
      universalIdentifier: MY_AGENDA_VIEW_STATUS_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: taskFields.status.universalIdentifier,
      operand: ViewFilterOperand.IS_NOT,
      value: NOT_DONE_STATUS_FILTER_VALUE,
    },
    {
      universalIdentifier: MY_AGENDA_VIEW_DUE_TODAY_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: taskFields.dueAt.universalIdentifier,
      operand: ViewFilterOperand.IS_TODAY,
      value: '',
      viewFilterGroupUniversalIdentifier:
        MY_AGENDA_VIEW_DUE_DATE_FILTER_GROUP_UNIVERSAL_IDENTIFIER,
      positionInViewFilterGroup: 0,
    },
    {
      universalIdentifier:
        MY_AGENDA_VIEW_DUE_TOMORROW_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: taskFields.dueAt.universalIdentifier,
      operand: ViewFilterOperand.IS_RELATIVE,
      value: TOMORROW_RELATIVE_DATE_FILTER_VALUE,
      viewFilterGroupUniversalIdentifier:
        MY_AGENDA_VIEW_DUE_DATE_FILTER_GROUP_UNIVERSAL_IDENTIFIER,
      positionInViewFilterGroup: 1,
    },
  ],
  sorts: [
    {
      universalIdentifier: MY_AGENDA_VIEW_SORT_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: taskFields.dueAt.universalIdentifier,
      direction: ViewSortDirection.ASC,
    },
  ],
});
