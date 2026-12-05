import { DIGEST_CATCH_UP_HOURS } from 'src/constants/reminder-delivery';
import { TASK_STATUS_DONE } from 'src/constants/task-type';
import { type DigestSections } from 'src/utils/build-task-emails';
import {
  type ReminderTaskNode,
  type WorkspaceMemberNode,
} from 'src/utils/task-records';
import {
  getEndOfLocalDay,
  getLocalDateKey,
  getLocalHour,
  resolveTimeZone,
} from 'src/utils/time-zone';

export type DigestSentDates = Record<string, string>;

export type DigestRecipient = {
  member: WorkspaceMemberNode & { userEmail: string };
  timeZone: string;
  localDateKey: string;
  endOfLocalDay: Date;
};

// The cron runs hourly; a member is due from their digest hour for a few
// hours, once per local day, so a skipped run is caught up but nobody gets
// a morning digest in the evening.
export const selectDigestRecipients = ({
  members,
  sentDates,
  digestHour,
  defaultTimeZone,
  now,
}: {
  members: WorkspaceMemberNode[];
  sentDates: DigestSentDates;
  digestHour: number;
  defaultTimeZone: string;
  now: Date;
}): DigestRecipient[] =>
  members.flatMap((member) => {
    const userEmail = (member.userEmail ?? '').trim();

    if (member.taskDigestOptOut === true || userEmail === '') {
      return [];
    }

    const timeZone = resolveTimeZone({
      memberTimeZone: member.timeZone,
      fallbackTimeZone: defaultTimeZone,
    });
    const localHour = getLocalHour(now, timeZone);
    const localDateKey = getLocalDateKey(now, timeZone);

    if (
      localHour < digestHour ||
      localHour > digestHour + DIGEST_CATCH_UP_HOURS ||
      sentDates[member.id] === localDateKey
    ) {
      return [];
    }

    return [
      {
        member: { ...member, userEmail },
        timeZone,
        localDateKey,
        endOfLocalDay: getEndOfLocalDay(now, timeZone),
      },
    ];
  });

const byDueAt = (left: ReminderTaskNode, right: ReminderTaskNode) =>
  Date.parse(left.dueAt ?? '') - Date.parse(right.dueAt ?? '');

// Overdue means past its due time now; due today means still ahead and
// before midnight in the rep's own time zone.
export const groupDigestTasks = ({
  tasks,
  recipient,
  now,
}: {
  tasks: ReminderTaskNode[];
  recipient: DigestRecipient;
  now: Date;
}): DigestSections => {
  const own = tasks
    .filter(
      (task) =>
        task.assigneeId === recipient.member.id &&
        task.status !== TASK_STATUS_DONE &&
        task.dueAt &&
        !Number.isNaN(Date.parse(task.dueAt)),
    )
    .sort(byDueAt);
  const nowMs = now.getTime();
  const endOfDayMs = recipient.endOfLocalDay.getTime();

  return {
    overdue: own.filter((task) => Date.parse(task.dueAt as string) < nowMs),
    dueToday: own.filter((task) => {
      const dueAtMs = Date.parse(task.dueAt as string);

      return dueAtMs >= nowMs && dueAtMs < endOfDayMs;
    }),
  };
};
