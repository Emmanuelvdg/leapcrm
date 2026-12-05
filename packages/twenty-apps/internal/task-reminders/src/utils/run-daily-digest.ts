import { type CoreApiClient } from 'twenty-client-sdk/core';

import { DIGEST_SENT_DATES_KEY } from 'src/constants/reminder-delivery';
import { buildDigestEmail } from 'src/utils/build-task-emails';
import {
  buildDigestPreferenceUrl,
  getDigestPreferenceSecret,
  type KeyValueStore,
  signDigestPreferenceToken,
} from 'src/utils/digest-preference-token';
import { type SendEmail } from 'src/utils/email-sender';
import { executeWithRetry } from 'src/utils/execute-with-retry';
import {
  type DigestSentDates,
  groupDigestTasks,
  selectDigestRecipients,
} from 'src/utils/select-digest';
import {
  chunk,
  fetchAllRecords,
  OPEN_TASK_FILTER,
  QUERY_MAX_RECORDS,
  type ReminderTaskNode,
  TASK_TARGET_SELECTION,
  WORKSPACE_MEMBER_SELECTION,
  type WorkspaceMemberNode,
} from 'src/utils/task-records';
import { hasTimeLeft } from 'src/utils/time-budget';

export type DailyDigestResult = {
  dueCount: number;
  sentCount: number;
  emptyCount: number;
  failedCount: number;
  isComplete: boolean;
};

const DIGEST_TASK_SELECTION = {
  id: true,
  title: true,
  dueAt: true,
  status: true,
  taskType: true,
  assigneeId: true,
  taskTargets: TASK_TARGET_SELECTION,
};

const EMPTY_RESULT: DailyDigestResult = {
  dueCount: 0,
  sentCount: 0,
  emptyCount: 0,
  failedCount: 0,
  isComplete: true,
};

const withRetry = (
  store: KeyValueStore,
  deadlineAt: number | undefined,
): KeyValueStore => ({
  get: <TValue>(key: string) =>
    executeWithRetry(() => store.get<TValue>(key), { deadlineAt }),
  set: (key, value) =>
    executeWithRetry(() => store.set(key, value), { deadlineAt }),
});

export const runDailyDigest = async ({
  client,
  store: rawStore,
  getSendEmail,
  baseUrl,
  digestHour,
  defaultTimeZone,
  now,
  deadlineAt,
}: {
  client: CoreApiClient;
  store: KeyValueStore;
  // The sender is only set up once someone is due, so most hourly runs cost
  // two reads.
  getSendEmail: () => Promise<SendEmail>;
  baseUrl: string | null;
  digestHour: number;
  defaultTimeZone: string;
  now: Date;
  deadlineAt?: number;
}): Promise<DailyDigestResult> => {
  const store = withRetry(rawStore, deadlineAt);
  const sentDates =
    (await store.get<DigestSentDates>(DIGEST_SENT_DATES_KEY)) ?? {};
  const fetchedMembers = await fetchAllRecords<WorkspaceMemberNode>({
    client,
    connectionName: 'workspaceMembers',
    filter: {},
    selection: WORKSPACE_MEMBER_SELECTION,
    deadlineAt,
  });
  const recipients = selectDigestRecipients({
    members: fetchedMembers.nodes,
    sentDates,
    digestHour,
    defaultTimeZone,
    now,
  });

  if (recipients.length === 0) {
    return { ...EMPTY_RESULT, isComplete: fetchedMembers.isComplete };
  }

  const sendEmail = await getSendEmail();
  const latestEndOfDay = new Date(
    Math.max(
      ...recipients.map((recipient) => recipient.endOfLocalDay.getTime()),
    ),
  );
  const tasks: ReminderTaskNode[] = [];
  let isComplete = fetchedMembers.isComplete;

  for (const recipientsChunk of chunk(recipients, QUERY_MAX_RECORDS)) {
    const fetchedTasks = await fetchAllRecords<ReminderTaskNode>({
      client,
      connectionName: 'tasks',
      filter: {
        and: [
          OPEN_TASK_FILTER,
          {
            assigneeId: {
              in: recipientsChunk.map((recipient) => recipient.member.id),
            },
          },
          { dueAt: { lt: latestEndOfDay.toISOString() } },
        ],
      },
      selection: DIGEST_TASK_SELECTION,
      orderBy: [{ dueAt: 'AscNullsLast' }],
      deadlineAt,
    });

    tasks.push(...fetchedTasks.nodes);

    // A partial task list would send a digest missing tasks; those reps
    // get theirs on the next run instead.
    if (!fetchedTasks.isComplete) {
      return {
        ...EMPTY_RESULT,
        dueCount: recipients.length,
        isComplete: false,
      };
    }
  }

  const secret = await getDigestPreferenceSecret({ store, shouldCreate: true });
  const result: DailyDigestResult = {
    ...EMPTY_RESULT,
    dueCount: recipients.length,
  };
  const updatedSentDates: DigestSentDates = { ...sentDates };
  let hasUnsavedSentDates = false;

  // Saved after every sent digest, so a failure or a kill later in the run
  // only risks resending the one in flight. A failed save is retried with
  // the next one.
  const saveSentDates = async () => {
    try {
      await store.set(DIGEST_SENT_DATES_KEY, { ...updatedSentDates });
      hasUnsavedSentDates = false;
    } catch (error) {
      console.error(
        `Task reminders could not record the digests sent so far: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  };

  for (const recipient of recipients) {
    if (!hasTimeLeft(deadlineAt)) {
      isComplete = false;
      break;
    }

    const sections = groupDigestTasks({ tasks, recipient, now });

    if (sections.overdue.length === 0 && sections.dueToday.length === 0) {
      result.emptyCount += 1;
      updatedSentDates[recipient.member.id] = recipient.localDateKey;
      hasUnsavedSentDates = true;
      continue;
    }

    const preferenceUrl = secret
      ? buildDigestPreferenceUrl({
          baseUrl,
          workspaceMemberId: recipient.member.id,
          token: await signDigestPreferenceToken({
            secret,
            workspaceMemberId: recipient.member.id,
          }),
        })
      : null;

    try {
      await sendEmail({
        to: recipient.member.userEmail,
        content: buildDigestEmail({
          sections,
          recipient: recipient.member,
          timeZone: recipient.timeZone,
          baseUrl,
          preferenceUrl,
        }),
      });
      result.sentCount += 1;
      updatedSentDates[recipient.member.id] = recipient.localDateKey;
      hasUnsavedSentDates = true;
    } catch (error) {
      result.failedCount += 1;
      console.error(
        `Task reminders could not send the daily digest to workspace member ${recipient.member.id}: ${error instanceof Error ? error.message : String(error)}`,
      );
      continue;
    }

    await saveSentDates();
  }

  if (hasUnsavedSentDates) {
    await store.set(DIGEST_SENT_DATES_KEY, updatedSentDates);
  }

  return { ...result, isComplete };
};
