import { WorkflowActionType } from 'twenty-shared/workflow';

import {
  type WorkflowAction,
  type WorkflowSendNotificationAction,
} from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const isWorkflowSendNotificationAction = (
  action: WorkflowAction,
): action is WorkflowSendNotificationAction => {
  return action.type === WorkflowActionType.SEND_NOTIFICATION;
};
