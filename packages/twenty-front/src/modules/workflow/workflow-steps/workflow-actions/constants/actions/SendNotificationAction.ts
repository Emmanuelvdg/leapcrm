import { type WorkflowActionType } from '@/workflow/types/Workflow';

export const SEND_NOTIFICATION_ACTION: {
  defaultLabel: string;
  type: Extract<WorkflowActionType, 'SEND_NOTIFICATION'>;
  icon: string;
} = {
  defaultLabel: 'Send Notification',
  type: 'SEND_NOTIFICATION',
  icon: 'IconBell',
};
