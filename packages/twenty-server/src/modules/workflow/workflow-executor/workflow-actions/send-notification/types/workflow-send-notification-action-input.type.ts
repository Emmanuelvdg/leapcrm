export type WorkflowSendNotificationRecipientType =
  | 'MEMBER'
  | 'ROLE'
  | 'RECORD_OWNER';

export type WorkflowSendNotificationActionInput = {
  recipientType: WorkflowSendNotificationRecipientType;
  workspaceMemberIds?: string[];
  roleId?: string | null;
  recordOwnerWorkspaceMemberId?: string | null;
  title: string;
  body?: string;
  link?: string;
  shouldSendEmail?: boolean;
};
