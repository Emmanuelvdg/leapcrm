import { type CoreApiClient } from 'twenty-client-sdk/core';

import { computeReminderAt } from 'src/utils/select-due-reminders';

export type TaskReminderTimeFields = {
  dueAt?: string | null;
  reminderMinutesBefore?: number | null;
  updatedAt?: string | null;
};

type CurrentReminderState = { id: string; reminderSentAt: string | null };

const reminderTimeKey = (fields: TaskReminderTimeFields): string | null =>
  computeReminderAt({
    dueAt: fields.dueAt,
    reminderMinutesBefore: fields.reminderMinutesBefore,
  })?.toISOString() ?? null;

export const hasReminderTimeChanged = ({
  before,
  after,
}: {
  before: TaskReminderTimeFields;
  after: TaskReminderTimeFields;
}): boolean =>
  reminderTimeKey(before) !== reminderTimeKey(after) ||
  (before.dueAt ?? null) !== (after.dueAt ?? null);

// A reminder sent after the change was computed from the new due time and
// stays; only one sent before it is stale. Without a change time, clearing
// is the safer side: a second reminder beats a missing one.
export const shouldClearReminderSentAt = ({
  reminderSentAt,
  changedAt,
}: {
  reminderSentAt: string | null;
  changedAt: string | null | undefined;
}): boolean => {
  if (!reminderSentAt) {
    return false;
  }

  const changedAtMs = changedAt ? Date.parse(changedAt) : Number.NaN;

  return Number.isNaN(changedAtMs) || Date.parse(reminderSentAt) < changedAtMs;
};

const fetchCurrentReminderState = async ({
  client,
  taskId,
}: {
  client: CoreApiClient;
  taskId: string;
}): Promise<CurrentReminderState | null> => {
  // The generated client only knows reminderSentAt once the app is installed.
  const selection: Record<string, unknown> = { id: true, reminderSentAt: true };
  const response = (await client.query({
    tasks: {
      __args: { filter: { id: { eq: taskId } }, first: 1 },
      edges: { node: selection },
    },
  } as Parameters<CoreApiClient['query']>[0])) as {
    tasks?: { edges: { node: CurrentReminderState }[] };
  };

  return response.tasks?.edges[0]?.node ?? null;
};

// Jobs can run late, so the decision uses the task as it is now, and the
// write only matches while reminderSentAt still holds the value read.
export const clearReminderSentAtOnReminderTimeChange = async ({
  client,
  taskId,
  before,
  after,
}: {
  client: CoreApiClient;
  taskId: string;
  before: TaskReminderTimeFields;
  after: TaskReminderTimeFields;
}): Promise<boolean> => {
  if (!hasReminderTimeChanged({ before, after })) {
    return false;
  }

  const current = await fetchCurrentReminderState({ client, taskId });

  if (
    !current ||
    !shouldClearReminderSentAt({
      reminderSentAt: current.reminderSentAt,
      changedAt: after.updatedAt,
    })
  ) {
    return false;
  }

  const filter: Record<string, unknown> = {
    id: { eq: taskId },
    reminderSentAt: { eq: current.reminderSentAt },
  };
  const data: Record<string, unknown> = { reminderSentAt: null };

  await client.mutation({
    updateTasks: { __args: { data, filter }, id: true },
  } as Parameters<CoreApiClient['mutation']>[0]);

  return true;
};
