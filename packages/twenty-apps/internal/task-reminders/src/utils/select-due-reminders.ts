import {
  MAX_REMINDER_MINUTES_BEFORE,
  REMINDER_LOOKBACK_MINUTES,
} from 'src/constants/reminder-delivery';
import { TASK_STATUS_DONE } from 'src/constants/task-type';
import {
  OPEN_TASK_FILTER,
  type ReminderTaskNode,
} from 'src/utils/task-records';

const MINUTE_MS = 60_000;

const isValidReminderMinutes = (
  minutes: number | null | undefined,
): minutes is number =>
  typeof minutes === 'number' &&
  Number.isFinite(minutes) &&
  minutes >= 0 &&
  minutes <= MAX_REMINDER_MINUTES_BEFORE;

export const computeReminderAt = ({
  dueAt,
  reminderMinutesBefore,
}: {
  dueAt: string | null | undefined;
  reminderMinutesBefore: number | null | undefined;
}): Date | null => {
  if (!dueAt || !isValidReminderMinutes(reminderMinutesBefore)) {
    return null;
  }

  const dueAtMs = Date.parse(dueAt);

  return Number.isNaN(dueAtMs)
    ? null
    : new Date(dueAtMs - reminderMinutesBefore * MINUTE_MS);
};

// Most reminders are minutes before the due time, so reading every task due
// in the next week for them would be wasteful. Tasks are read per offset
// band instead, each with the due-date window its offsets allow.
const REMINDER_OFFSET_BANDS_MINUTES: [number, number][] = [
  [0, 60],
  [60, 24 * 60],
  [24 * 60, MAX_REMINDER_MINUTES_BEFORE],
];

const toIsoString = (now: Date, offsetMinutes: number): string =>
  new Date(now.getTime() + offsetMinutes * MINUTE_MS).toISOString();

// The reminder time is computed, so the server can only narrow by due date:
// an offset m inside (low, high] with a reminder time inside
// [now - lookback, now] needs a due date inside
// [now - lookback + low, now + high].
export const buildDueReminderFilter = (now: Date): Record<string, unknown> => ({
  and: [
    OPEN_TASK_FILTER,
    { reminderSentAt: { is: 'NULL' } },
    { assigneeId: { is: 'NOT_NULL' } },
    {
      or: REMINDER_OFFSET_BANDS_MINUTES.map(([low, high], index) => ({
        and: [
          index === 0
            ? { reminderMinutesBefore: { gte: low } }
            : { reminderMinutesBefore: { gt: low } },
          { reminderMinutesBefore: { lte: high } },
          {
            dueAt: {
              gte: toIsoString(now, low - REMINDER_LOOKBACK_MINUTES),
            },
          },
          { dueAt: { lte: toIsoString(now, high) } },
        ],
      })),
    },
  ],
});

// Runs every 5 minutes but does not trust that: every reminder whose time
// has passed and was not sent yet is due, however late or skipped the
// previous run was, up to the lookback cap.
export const isReminderDue = ({
  task,
  now,
}: {
  task: ReminderTaskNode;
  now: Date;
}): boolean => {
  if (
    task.status === TASK_STATUS_DONE ||
    task.reminderSentAt ||
    !task.assigneeId
  ) {
    return false;
  }

  const reminderAt = computeReminderAt({
    dueAt: task.dueAt,
    reminderMinutesBefore: task.reminderMinutesBefore,
  });

  if (!reminderAt) {
    return false;
  }

  const ageMs = now.getTime() - reminderAt.getTime();

  return ageMs >= 0 && ageMs <= REMINDER_LOOKBACK_MINUTES * MINUTE_MS;
};

export const selectDueReminders = ({
  tasks,
  now,
}: {
  tasks: ReminderTaskNode[];
  now: Date;
}): ReminderTaskNode[] => tasks.filter((task) => isReminderDue({ task, now }));
