import { type CoreApiClient } from 'twenty-client-sdk/core';

import { type SendEmail } from 'src/utils/email-sender';
import { executeWithRetry } from 'src/utils/execute-with-retry';
import {
  buildDueReminderFilter,
  selectDueReminders,
} from 'src/utils/select-due-reminders';
import { sendTaskReminder } from 'src/utils/send-task-reminder';
import {
  chunk,
  fetchAllRecords,
  QUERY_MAX_RECORDS,
  type ReminderTaskNode,
  TASK_TARGET_SELECTION,
  WORKSPACE_MEMBER_SELECTION,
  type WorkspaceMemberNode,
} from 'src/utils/task-records';
import { resolveTimeZone } from 'src/utils/time-zone';
import { hasTimeLeft } from 'src/utils/time-budget';

// Tasks are claimed a few at a time so a run stopped by its deadline only
// has a small batch to hand back.
const CLAIM_BATCH_SIZE = 25;

export type DueRemindersResult = {
  dueCount: number;
  sentCount: number;
  failedCount: number;
  skippedCount: number;
  isComplete: boolean;
};

const REMINDER_TASK_SELECTION = {
  id: true,
  title: true,
  dueAt: true,
  status: true,
  taskType: true,
  reminderMinutesBefore: true,
  reminderSentAt: true,
  assigneeId: true,
  taskTargets: TASK_TARGET_SELECTION,
};

const updateTasks = async ({
  client,
  filter,
  data,
  deadlineAt,
}: {
  client: CoreApiClient;
  filter: Record<string, unknown>;
  data: Record<string, unknown>;
  deadlineAt?: number;
}): Promise<string[]> => {
  const response = (await executeWithRetry(
    () =>
      client.mutation({
        updateTasks: { __args: { data, filter }, id: true },
      } as Parameters<CoreApiClient['mutation']>[0]),
    { deadlineAt },
  )) as { updateTasks?: { id: string }[] | null };

  return (response.updateTasks ?? []).map((task) => task.id);
};

// Marking before sending, and only where reminderSentAt is still empty,
// means two overlapping runs never both send the same reminder.
const claimTasks = ({
  client,
  taskIds,
  claimedAt,
  deadlineAt,
}: {
  client: CoreApiClient;
  taskIds: string[];
  claimedAt: string;
  deadlineAt?: number;
}) =>
  updateTasks({
    client,
    filter: { id: { in: taskIds }, reminderSentAt: { is: 'NULL' } },
    data: { reminderSentAt: claimedAt },
    deadlineAt,
  });

// Only undoes this run's own claim: a due date changed meanwhile has already
// cleared it, and a later claim must stay.
const releaseTasks = async ({
  client,
  taskIds,
  claimedAt,
  deadlineAt,
}: {
  client: CoreApiClient;
  taskIds: string[];
  claimedAt: string;
  deadlineAt?: number;
}) => {
  if (taskIds.length === 0) {
    return;
  }

  try {
    await updateTasks({
      client,
      filter: { id: { in: taskIds }, reminderSentAt: { eq: claimedAt } },
      data: { reminderSentAt: null },
      deadlineAt,
    });
  } catch (error) {
    console.error(
      `Task reminders could not hand back ${taskIds.length} unsent reminders; they will not be retried: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};

export const fetchMembersByIds = async ({
  client,
  memberIds,
  deadlineAt,
}: {
  client: CoreApiClient;
  memberIds: string[];
  deadlineAt?: number;
}): Promise<Map<string, WorkspaceMemberNode>> => {
  const members = new Map<string, WorkspaceMemberNode>();

  for (const idsChunk of chunk(memberIds, QUERY_MAX_RECORDS)) {
    const { nodes } = await fetchAllRecords<WorkspaceMemberNode>({
      client,
      connectionName: 'workspaceMembers',
      filter: { id: { in: idsChunk } },
      selection: WORKSPACE_MEMBER_SELECTION,
      deadlineAt,
    });

    for (const member of nodes) {
      members.set(member.id, member);
    }
  }

  return members;
};

const hasEmail = (
  member: WorkspaceMemberNode | undefined,
): member is WorkspaceMemberNode & { userEmail: string } =>
  (member?.userEmail ?? '').trim() !== '';

export const runDueReminders = async ({
  client,
  sendEmail,
  baseUrl,
  defaultTimeZone,
  now,
  deadlineAt,
}: {
  client: CoreApiClient;
  sendEmail: SendEmail;
  baseUrl: string | null;
  defaultTimeZone: string;
  now: Date;
  deadlineAt?: number;
}): Promise<DueRemindersResult> => {
  const fetched = await fetchAllRecords<ReminderTaskNode>({
    client,
    connectionName: 'tasks',
    filter: buildDueReminderFilter(now),
    selection: REMINDER_TASK_SELECTION,
    orderBy: [{ dueAt: 'AscNullsLast' }],
    deadlineAt,
  });
  const dueTasks = selectDueReminders({ tasks: fetched.nodes, now });
  const members = await fetchMembersByIds({
    client,
    memberIds: [...new Set(dueTasks.map((task) => task.assigneeId as string))],
    deadlineAt,
  });

  const result: DueRemindersResult = {
    dueCount: dueTasks.length,
    sentCount: 0,
    failedCount: 0,
    skippedCount: 0,
    isComplete: fetched.isComplete,
  };

  const deliverableTasks = dueTasks.filter((task) => {
    const isDeliverable = hasEmail(members.get(task.assigneeId as string));

    if (!isDeliverable) {
      result.skippedCount += 1;
    }

    return isDeliverable;
  });

  for (const batch of chunk(deliverableTasks, CLAIM_BATCH_SIZE)) {
    if (!hasTimeLeft(deadlineAt)) {
      result.isComplete = false;
      break;
    }

    const claimedAt = new Date().toISOString();
    const claimedIds = new Set(
      await claimTasks({
        client,
        taskIds: batch.map((task) => task.id),
        claimedAt,
        deadlineAt,
      }),
    );
    const unsentIds: string[] = [];

    for (const task of batch.filter(({ id }) => claimedIds.has(id))) {
      if (!hasTimeLeft(deadlineAt)) {
        result.isComplete = false;
        unsentIds.push(task.id);
        continue;
      }

      const recipient = members.get(task.assigneeId as string);

      if (!hasEmail(recipient)) {
        continue;
      }

      try {
        await sendTaskReminder({
          task,
          recipient,
          timeZone: resolveTimeZone({
            memberTimeZone: recipient.timeZone,
            fallbackTimeZone: defaultTimeZone,
          }),
          baseUrl,
          sendEmail,
        });
        result.sentCount += 1;
      } catch (error) {
        result.failedCount += 1;
        unsentIds.push(task.id);
        console.error(
          `Task reminders could not send the reminder for task ${task.id}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    await releaseTasks({ client, taskIds: unsentIds, claimedAt, deadlineAt });
  }

  return result;
};
