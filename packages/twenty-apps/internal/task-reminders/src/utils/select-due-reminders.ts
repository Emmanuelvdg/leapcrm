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

// The reminder time is computed, so the server can only narrow by due date:
// a reminder time inside [now - lookback, now] needs a due date inside
// [now - lookback, now + the largest offset].
export const buildDueReminderFilter = (now: Date): Record<string, unknown> => ({
  and: [
    OPEN_TASK_FILTER,
    { reminderSentAt: { is: 'NULL' } },
    { reminderMinutesBefore: { is: 'NOT_NULL' } },
    { assigneeId: { is: 'NOT_NULL' } },
    {
      dueAt: {
        gte: new Date(
          now.getTime() - REMINDER_LOOKBACK_MINUTES * MINUTE_MS,
        ).toISOString(),
      },
    },
    {
      dueAt: {
        lte: new Date(
          now.getTime() + MAX_REMINDER_MINUTES_BEFORE * MINUTE_MS,
        ).toISOString(),
      },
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
