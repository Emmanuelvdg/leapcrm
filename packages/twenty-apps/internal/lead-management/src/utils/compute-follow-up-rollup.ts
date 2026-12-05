import { DONE_TASK_STATUS } from 'src/constants/follow-up-settings';

export type FollowUpTask = {
  id: string;
  status: string | null;
  dueAt: string | null;
  deletedAt?: string | null;
};

export type FollowUpRollup = {
  openTaskCount: number;
  overdueTaskCount: number;
  nextTaskDueAt: string | null;
};

export const EMPTY_FOLLOW_UP_ROLLUP: FollowUpRollup = {
  openTaskCount: 0,
  overdueTaskCount: 0,
  nextTaskDueAt: null,
};

const parseDate = (value: string | null | undefined): Date | null => {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

// nextTaskDueAt only holds future dates, so the hourly refresh can find the
// records whose next task just became overdue with a "due before now" filter.
export const computeFollowUpRollup = ({
  tasks,
  now,
}: {
  tasks: FollowUpTask[];
  now: Date;
}): FollowUpRollup => {
  const seenTaskIds = new Set<string>();
  let openTaskCount = 0;
  let overdueTaskCount = 0;
  let nextTaskDueAt: Date | null = null;

  for (const task of tasks) {
    if (seenTaskIds.has(task.id)) {
      continue;
    }

    seenTaskIds.add(task.id);

    if (task.deletedAt || task.status === DONE_TASK_STATUS) {
      continue;
    }

    openTaskCount += 1;

    const dueAt = parseDate(task.dueAt);

    if (!dueAt) {
      continue;
    }

    if (dueAt.getTime() < now.getTime()) {
      overdueTaskCount += 1;
    } else if (!nextTaskDueAt || dueAt.getTime() < nextTaskDueAt.getTime()) {
      nextTaskDueAt = dueAt;
    }
  }

  return {
    openTaskCount,
    overdueTaskCount,
    nextTaskDueAt: nextTaskDueAt?.toISOString() ?? null,
  };
};

const toTime = (value: string | null | undefined): number | null =>
  parseDate(value)?.getTime() ?? null;

export const isSameFollowUpRollup = (
  current: Partial<FollowUpRollup>,
  next: FollowUpRollup,
): boolean =>
  (current.openTaskCount ?? 0) === next.openTaskCount &&
  (current.overdueTaskCount ?? 0) === next.overdueTaskCount &&
  toTime(current.nextTaskDueAt) === toTime(next.nextTaskDueAt);

export const computeFirstResponseMinutes = ({
  createdAt,
  firstOutboundAt,
}: {
  createdAt: string | null | undefined;
  firstOutboundAt: string | null | undefined;
}): number | null => {
  const created = parseDate(createdAt);
  const outbound = parseDate(firstOutboundAt);

  if (!created || !outbound) {
    return null;
  }

  // People created by syncing an email the team sent already have an
  // outbound contact at creation time.
  return Math.max(
    0,
    Math.round((outbound.getTime() - created.getTime()) / 60_000),
  );
};

export const computeAwaitingFirstContact = ({
  leadStatus,
  lastContactAt,
  createdAt,
  notContactedAfterHours,
  now,
}: {
  leadStatus: string | null | undefined;
  lastContactAt: string | null | undefined;
  createdAt: string | null | undefined;
  notContactedAfterHours: number;
  now: Date;
}): boolean => {
  const created = parseDate(createdAt);

  if (!leadStatus || parseDate(lastContactAt) || !created) {
    return false;
  }

  return (
    now.getTime() - created.getTime() >= notContactedAfterHours * 3_600_000
  );
};
