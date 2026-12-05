import { buildReminderEmail } from 'src/utils/build-task-emails';
import { type SendEmail } from 'src/utils/email-sender';
import {
  type ReminderTaskNode,
  type WorkspaceMemberNode,
} from 'src/utils/task-records';

export type TaskReminderDelivery = {
  task: ReminderTaskNode;
  recipient: WorkspaceMemberNode & { userEmail: string };
  timeZone: string;
  baseUrl: string | null;
  sendEmail: SendEmail;
};

// The one place a due reminder reaches the assignee, so a new channel (the
// in-app notification planned next) is added here and every reminder gets
// it. Throwing makes the caller release the task for the next run.
export const sendTaskReminder = async ({
  task,
  recipient,
  timeZone,
  baseUrl,
  sendEmail,
}: TaskReminderDelivery): Promise<void> => {
  await sendEmail({
    recipientWorkspaceMemberId: recipient.id,
    content: buildReminderEmail({ task, recipient, timeZone, baseUrl }),
  });
};
