import { type WorkflowActionType } from '@/workflow/types/Workflow';
import { CODE_ACTION } from '@/workflow/workflow-steps/workflow-actions/constants/actions/CodeAction';
import { CREATE_CALENDAR_EVENT_ACTION } from '@/workflow/workflow-steps/workflow-actions/constants/actions/CreateCalendarEventAction';
import { DRAFT_EMAIL_ACTION } from '@/workflow/workflow-steps/workflow-actions/constants/actions/DraftEmailAction';
import { HTTP_REQUEST_ACTION } from '@/workflow/workflow-steps/workflow-actions/constants/actions/HttpRequestAction';
import { API_CONNECTION_CALL_ACTION } from '@/workflow/workflow-steps/workflow-actions/constants/actions/ApiConnectionCallAction';
import { MCP_TOOL_CALL_ACTION } from '@/workflow/workflow-steps/workflow-actions/constants/actions/McpToolCallAction';
import { SEND_EMAIL_ACTION } from '@/workflow/workflow-steps/workflow-actions/constants/actions/SendEmailAction';
import { SEND_NOTIFICATION_ACTION } from '@/workflow/workflow-steps/workflow-actions/constants/actions/SendNotificationAction';

export const CORE_ACTIONS: Array<{
  defaultLabel: string;
  type: Extract<
    WorkflowActionType,
    | 'CODE'
    | 'SEND_EMAIL'
    | 'SEND_NOTIFICATION'
    | 'DRAFT_EMAIL'
    | 'HTTP_REQUEST'
    | 'MCP_TOOL_CALL'
    | 'API_CONNECTION_CALL'
    | 'CREATE_CALENDAR_EVENT'
  >;
  icon: string;
}> = [
  SEND_EMAIL_ACTION,
  SEND_NOTIFICATION_ACTION,
  DRAFT_EMAIL_ACTION,
  CREATE_CALENDAR_EVENT_ACTION,
  CODE_ACTION,
  HTTP_REQUEST_ACTION,
  MCP_TOOL_CALL_ACTION,
  API_CONNECTION_CALL_ACTION,
];
