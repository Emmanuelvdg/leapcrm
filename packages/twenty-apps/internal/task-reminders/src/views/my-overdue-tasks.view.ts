import {
  defineView,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  ViewFilterOperand,
  ViewSortDirection,
  ViewType,
} from 'twenty-sdk/define';

import {
  MY_OVERDUE_TASKS_VIEW_ASSIGNEE_FILTER_UNIVERSAL_IDENTIFIER,
  MY_OVERDUE_TASKS_VIEW_DUE_AT_FIELD_UNIVERSAL_IDENTIFIER,
  MY_OVERDUE_TASKS_VIEW_DUE_AT_FILTER_UNIVERSAL_IDENTIFIER,
  MY_OVERDUE_TASKS_VIEW_SORT_UNIVERSAL_IDENTIFIER,
  MY_OVERDUE_TASKS_VIEW_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  MY_OVERDUE_TASKS_VIEW_STATUS_FILTER_UNIVERSAL_IDENTIFIER,
  MY_OVERDUE_TASKS_VIEW_TASK_TARGETS_FIELD_UNIVERSAL_IDENTIFIER,
  MY_OVERDUE_TASKS_VIEW_TASK_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
  MY_OVERDUE_TASKS_VIEW_TITLE_FIELD_UNIVERSAL_IDENTIFIER,
  MY_OVERDUE_TASKS_VIEW_UNIVERSAL_IDENTIFIER,
  TASK_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { taskViewColumn } from 'src/utils/task-view-column';
import {
  ASSIGNEE_IS_ME_FILTER_VALUE,
  NOT_DONE_STATUS_FILTER_VALUE,
} from 'src/utils/task-view-filter-values';

const taskFields = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task.fields;

export default defineView({
  universalIdentifier: MY_OVERDUE_TASKS_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'My overdue',
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task.universalIdentifier,
  type: ViewType.TABLE,
  icon: 'IconAlarm',
  position: 2,
  fields: [
    taskViewColumn(
      MY_OVERDUE_TASKS_VIEW_TITLE_FIELD_UNIVERSAL_IDENTIFIER,
      taskFields.title.universalIdentifier,
      0,
      240,
    ),
    taskViewColumn(
      MY_OVERDUE_TASKS_VIEW_TASK_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
      TASK_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
      1,
      120,
    ),
    taskViewColumn(
      MY_OVERDUE_TASKS_VIEW_DUE_AT_FIELD_UNIVERSAL_IDENTIFIER,
      taskFields.dueAt.universalIdentifier,
      2,
      160,
    ),
    taskViewColumn(
      MY_OVERDUE_TASKS_VIEW_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
      taskFields.status.universalIdentifier,
      3,
      120,
    ),
    taskViewColumn(
      MY_OVERDUE_TASKS_VIEW_TASK_TARGETS_FIELD_UNIVERSAL_IDENTIFIER,
      taskFields.taskTargets.universalIdentifier,
      4,
      220,
    ),
  ],
  filters: [
    {
      universalIdentifier:
        MY_OVERDUE_TASKS_VIEW_ASSIGNEE_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: taskFields.assignee.universalIdentifier,
      operand: ViewFilterOperand.IS,
      value: ASSIGNEE_IS_ME_FILTER_VALUE,
    },
    {
      universalIdentifier:
        MY_OVERDUE_TASKS_VIEW_STATUS_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: taskFields.status.universalIdentifier,
      operand: ViewFilterOperand.IS_NOT,
      value: NOT_DONE_STATUS_FILTER_VALUE,
    },
    {
      universalIdentifier:
        MY_OVERDUE_TASKS_VIEW_DUE_AT_FILTER_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: taskFields.dueAt.universalIdentifier,
      operand: ViewFilterOperand.IS_IN_PAST,
      value: '',
    },
  ],
  sorts: [
    {
      universalIdentifier: MY_OVERDUE_TASKS_VIEW_SORT_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: taskFields.dueAt.universalIdentifier,
      direction: ViewSortDirection.ASC,
    },
  ],
});
