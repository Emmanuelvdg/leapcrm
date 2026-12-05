import { describe, expect, it } from 'vitest';

import {
  computeAwaitingFirstContact,
  computeFirstResponseMinutes,
  computeFollowUpRollup,
  type FollowUpTask,
  isSameFollowUpRollup,
} from 'src/utils/compute-follow-up-rollup';

const NOW = new Date('2026-12-04T12:00:00.000Z');
const YESTERDAY = '2026-12-03T12:00:00.000Z';
const TOMORROW = '2026-12-05T12:00:00.000Z';
const NEXT_WEEK = '2026-12-11T12:00:00.000Z';

const task = (overrides: Partial<FollowUpTask>): FollowUpTask => ({
  id: 'task-1',
  status: 'TODO',
  dueAt: null,
  deletedAt: null,
  ...overrides,
});

describe('computeFollowUpRollup', () => {
  it('returns zero counts and no due date without tasks', () => {
    expect(computeFollowUpRollup({ tasks: [], now: NOW })).toEqual({
      openTaskCount: 0,
      overdueTaskCount: 0,
      nextTaskDueAt: null,
    });
  });

  it('counts to-do and in-progress tasks as open, with or without a due date', () => {
    expect(
      computeFollowUpRollup({
        tasks: [
          task({ id: 'task-1', status: 'TODO' }),
          task({ id: 'task-2', status: 'IN_PROGRESS', dueAt: TOMORROW }),
          task({ id: 'task-3', status: null }),
        ],
        now: NOW,
      }),
    ).toEqual({
      openTaskCount: 3,
      overdueTaskCount: 0,
      nextTaskDueAt: TOMORROW,
    });
  });

  it('ignores completed tasks, even overdue ones', () => {
    expect(
      computeFollowUpRollup({
        tasks: [
          task({ id: 'task-1', status: 'DONE', dueAt: YESTERDAY }),
          task({ id: 'task-2', status: 'DONE', dueAt: TOMORROW }),
        ],
        now: NOW,
      }),
    ).toEqual({ openTaskCount: 0, overdueTaskCount: 0, nextTaskDueAt: null });
  });

  it('ignores deleted tasks', () => {
    expect(
      computeFollowUpRollup({
        tasks: [
          task({
            id: 'task-1',
            dueAt: YESTERDAY,
            deletedAt: NOW.toISOString(),
          }),
          task({ id: 'task-2', dueAt: TOMORROW }),
        ],
        now: NOW,
      }),
    ).toEqual({
      openTaskCount: 1,
      overdueTaskCount: 0,
      nextTaskDueAt: TOMORROW,
    });
  });

  it('counts open tasks past their due date as overdue and keeps only future dates as next due', () => {
    expect(
      computeFollowUpRollup({
        tasks: [
          task({ id: 'task-1', dueAt: YESTERDAY }),
          task({ id: 'task-2', dueAt: NEXT_WEEK }),
          task({ id: 'task-3', dueAt: TOMORROW }),
        ],
        now: NOW,
      }),
    ).toEqual({
      openTaskCount: 3,
      overdueTaskCount: 1,
      nextTaskDueAt: TOMORROW,
    });
  });

  it('counts a task linked twice to the same record once', () => {
    expect(
      computeFollowUpRollup({
        tasks: [
          task({ id: 'task-1', dueAt: YESTERDAY }),
          task({ id: 'task-1', dueAt: YESTERDAY }),
        ],
        now: NOW,
      }),
    ).toEqual({ openTaskCount: 1, overdueTaskCount: 1, nextTaskDueAt: null });
  });

  it('treats an unparseable due date as no due date', () => {
    expect(
      computeFollowUpRollup({
        tasks: [task({ dueAt: 'not a date' })],
        now: NOW,
      }),
    ).toEqual({ openTaskCount: 1, overdueTaskCount: 0, nextTaskDueAt: null });
  });
});

describe('isSameFollowUpRollup', () => {
  it('compares due dates by instant, not by string format', () => {
    expect(
      isSameFollowUpRollup(
        {
          openTaskCount: 1,
          overdueTaskCount: 0,
          nextTaskDueAt: '2026-12-05T12:00:00Z',
        },
        { openTaskCount: 1, overdueTaskCount: 0, nextTaskDueAt: TOMORROW },
      ),
    ).toBe(true);
  });

  it('detects a changed count', () => {
    expect(
      isSameFollowUpRollup(
        { openTaskCount: 2, overdueTaskCount: 0, nextTaskDueAt: null },
        { openTaskCount: 1, overdueTaskCount: 0, nextTaskDueAt: null },
      ),
    ).toBe(false);
  });
});

describe('computeFirstResponseMinutes', () => {
  it('returns the minutes from creation to the outbound contact', () => {
    expect(
      computeFirstResponseMinutes({
        createdAt: '2026-12-04T10:00:00.000Z',
        firstOutboundAt: '2026-12-04T11:30:20.000Z',
      }),
    ).toBe(90);
  });

  it('returns 0 when the outbound contact predates the person', () => {
    expect(
      computeFirstResponseMinutes({
        createdAt: '2026-12-04T10:00:00.000Z',
        firstOutboundAt: '2026-12-04T09:59:00.000Z',
      }),
    ).toBe(0);
  });

  it('returns null without an outbound contact', () => {
    expect(
      computeFirstResponseMinutes({
        createdAt: '2026-12-04T10:00:00.000Z',
        firstOutboundAt: null,
      }),
    ).toBeNull();
  });
});

describe('computeAwaitingFirstContact', () => {
  const base = {
    leadStatus: 'NEW',
    lastContactAt: null,
    createdAt: '2026-12-03T11:00:00.000Z',
    notContactedAfterHours: 24,
    now: NOW,
  };

  it('flags a lead with no contact created longer ago than the threshold', () => {
    expect(computeAwaitingFirstContact(base)).toBe(true);
  });

  it('does not flag a lead still within the threshold', () => {
    expect(
      computeAwaitingFirstContact({
        ...base,
        createdAt: '2026-12-04T00:00:00.000Z',
      }),
    ).toBe(false);
  });

  it('does not flag a contacted lead', () => {
    expect(
      computeAwaitingFirstContact({ ...base, lastContactAt: YESTERDAY }),
    ).toBe(false);
  });

  it('does not flag a person who is not a lead', () => {
    expect(computeAwaitingFirstContact({ ...base, leadStatus: null })).toBe(
      false,
    );
  });
});
