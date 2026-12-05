import { TASK_STATUS_DONE } from 'src/constants/task-type';

// Relation filters store their value as a JSON string; the front swaps
// isCurrentWorkspaceMemberSelected for whoever opens the view.
export const ASSIGNEE_IS_ME_FILTER_VALUE = JSON.stringify({
  isCurrentWorkspaceMemberSelected: true,
  selectedRecordIds: [],
});

export const NOT_DONE_STATUS_FILTER_VALUE = [TASK_STATUS_DONE];

// Without a time zone suffix the front resolves the day in the viewer's zone.
export const TOMORROW_RELATIVE_DATE_FILTER_VALUE = 'NEXT_1_DAY';
