import { type CoreApiClient } from 'twenty-client-sdk/core';

import { type SendEmail } from 'src/utils/email-sender';
import { executeWithRetry } from 'src/utils/execute-with-retry';
import {
  buildDueReminderFilter,
  isReminderDue,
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

// Linked records are only read for the few tasks actually reminded.
const SCAN_TASK_SELECTION = {
  id: true,
  dueAt: true,
  status: true,
  reminderMinutesBefore: true,
  reminderSentAt: true,
  assigneeId: true,
};

const CLAIMED_TASK_SELECTION = {
  id: true,
  title: true,
  dueAt: true,
  status: true,
  taskType: true,
  reminderMinutesBefore: true,
  assigneeId: true,
};

const updateTasks = async <TNode extends { id: string }>({
  client,
  filter,
  data,
  selection,
  deadlineAt,
}: {
  client: CoreApiClient;
  filter: Record<string, unknown>;
  data: Record<string, unknown>;
  selection: Record<string, unknown>;
  deadlineAt?: number;
}): Promise<TNode[]> => {
  const response = (await executeWithRetry(
    () =>
      client.mutation({
        updateTasks: { __args: { data, filter }, ...selection },
      } as Parameters<CoreApiClient['mutation']>[0]),
    { deadlineAt },
  )) as { updateTasks?: TNode[] | null };

  return response.updateTasks ?? [];
};

// Marking before sending, and only where reminderSentAt is still empty,
// means two overlapping runs never both send the same reminder. The claim
// returns the task as it was written, so a task completed or rescheduled
// since the scan is caught before anything is sent.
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
  updateTasks<ReminderTaskNode>({
    client,
    filter: { id: { in: taskIds }, reminderSentAt: { is: 'NULL' } },
    data: { reminderSentAt: claimedAt },
    selection: CLAIMED_TASK_SELECTION,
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
      selection: { id: true },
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

// The email still goes out without the linked records when they cannot be
// read.
const fetchTaskTargetsByTaskId = async ({
  client,
  taskIds,
  deadlineAt,
}: {
  client: CoreApiClient;
  taskIds: string[];
  deadlineAt?: number;
}): Promise<Map<string, ReminderTaskNode['taskTargets']>> => {
  const targets = new Map<string, ReminderTaskNode['taskTargets']>();

  if (taskIds.length === 0) {
    return targets;
  }

  try {
    const { nodes } = await fetchAllRecords<
      Pick<ReminderTaskNode, 'id' | 'taskTargets'>
    >({
      client,
      connectionName: 'tasks',
      filter: { id: { in: taskIds } },
      selection: { id: true, taskTargets: TASK_TARGET_SELECTION },
      deadlineAt,
    });

    for (const task of nodes) {
      targets.set(task.id, task.taskTargets);
    }
  } catch (error) {
    console.warn(
      `Task reminders could not read the records linked to ${taskIds.length} tasks: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  return targets;
};

const hasEmail = (
  member: WorkspaceMemberNode | undefined,
): member is WorkspaceMemberNode & { userEmail: string } =>
  (member?.userEmail ?? '').trim() !== '';

export const runDueReminders = async ({
  client,
  getSendEmail,
  getBaseUrl,
  defaultTimeZone,
  now,
  deadlineAt,
}: {
  client: CoreApiClient;
  // The sender and the workspace URL cost metadata calls, so they are only
  // set up once a reminder is due; most runs find none.
  getSendEmail: () => Promise<SendEmail>;
  getBaseUrl: () => Promise<string | null>;
  defaultTimeZone: string;
  now: Date;
  deadlineAt?: number;
}): Promise<DueRemindersResult> => {
  const fetched = await fetchAllRecords<ReminderTaskNode>({
    client,
    connectionName: 'tasks',
    filter: buildDueReminderFilter(now),
    selection: SCAN_TASK_SELECTION,
    orderBy: [{ dueAt: 'AscNullsLast' }],
    deadlineAt,
  });
  const dueTasks = selectDueReminders({ tasks: fetched.nodes, now });
  const result: DueRemindersResult = {
    dueCount: dueTasks.length,
    sentCount: 0,
    failedCount: 0,
    skippedCount: 0,
    isComplete: fetched.isComplete,
  };

  if (dueTasks.length === 0) {
    return result;
  }

  const members = await fetchMembersByIds({
    client,
    memberIds: [...new Set(dueTasks.map((task) => task.assigneeId as string))],
    deadlineAt,
  });

  const deliverableTasks = dueTasks.filter((task) => {
    const isDeliverable = hasEmail(members.get(task.assigneeId as string));

    if (!isDeliverable) {
      result.skippedCount += 1;
    }

    return isDeliverable;
  });

  if (deliverableTasks.length === 0) {
    return result;
  }

  const sendEmail = await getSendEmail();
  const baseUrl = await getBaseUrl();

  for (const batch of chunk(deliverableTasks, CLAIM_BATCH_SIZE)) {
    if (!hasTimeLeft(deadlineAt)) {
      result.isComplete = false;
      break;
    }

    const claimedAt = new Date().toISOString();
    const claimedTasks = await claimTasks({
      client,
      taskIds: batch.map((task) => task.id),
      claimedAt,
      deadlineAt,
    });
    const sentIds = new Set<string>();

    try {
      const stillDueTasks = claimedTasks.filter((task) =>
        isReminderDue({ task: { ...task, reminderSentAt: null }, now }),
      );
      const newAssigneeIds = [
        ...new Set(
          stillDueTasks
            .map((task) => task.assigneeId as string)
            .filter((assigneeId) => !members.has(assigneeId)),
        ),
      ];

      for (const [memberId, member] of await fetchMembersByIds({
        client,
        memberIds: newAssigneeIds,
        deadlineAt,
      })) {
        members.set(memberId, member);
      }

      const targetsByTaskId = await fetchTaskTargetsByTaskId({
        client,
        taskIds: stillDueTasks.map((task) => task.id),
        deadlineAt,
      });

      for (const task of stillDueTasks) {
        if (!hasTimeLeft(deadlineAt)) {
          result.isComplete = false;
          break;
        }

        const recipient = members.get(task.assigneeId as string);

        if (!hasEmail(recipient)) {
          result.skippedCount += 1;
          continue;
        }

        try {
          await sendTaskReminder({
            task: { ...task, taskTargets: targetsByTaskId.get(task.id) },
            recipient,
            timeZone: resolveTimeZone({
              memberTimeZone: recipient.timeZone,
              fallbackTimeZone: defaultTimeZone,
            }),
            baseUrl,
            sendEmail,
          });
          sentIds.add(task.id);
          result.sentCount += 1;
        } catch (error) {
          result.failedCount += 1;
          console.error(
            `Task reminders could not send the reminder for task ${task.id}: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      }
    } finally {
      // Tasks no longer due, not deliverable, failed or left for lack of
      // time go back so the next run decides on them again.
      await releaseTasks({
        client,
        taskIds: claimedTasks
          .map((task) => task.id)
          .filter((taskId) => !sentIds.has(taskId)),
        claimedAt,
        deadlineAt,
      });
    }
  }

  return result;
};
