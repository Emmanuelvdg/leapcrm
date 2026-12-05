import { type WorkflowSendNotificationActionInput } from 'src/modules/workflow/workflow-executor/workflow-actions/send-notification/types/workflow-send-notification-action-input.type';
import { type BaseWorkflowActionSettings } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action-settings.type';

export type WorkflowSendNotificationActionSettings =
  BaseWorkflowActionSettings & {
    input: WorkflowSendNotificationActionInput;
  };
