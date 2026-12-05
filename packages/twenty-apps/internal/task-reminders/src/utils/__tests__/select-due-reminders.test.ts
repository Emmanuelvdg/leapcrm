import { describe, expect, it } from 'vitest';

import {
  buildDueReminderFilter,
  computeReminderAt,
  selectDueReminders,
} from 'src/utils/select-due-reminders';
import { type ReminderTaskNode } from 'src/utils/task-records';

const NOW = new Date('2026-12-05T10:00:00.000Z');

const task = (overrides: Partial<ReminderTaskNode>): ReminderTaskNode => ({
  id: 'task-1',
  title: 'Call Asha',
  dueAt: '2026-12-05T10:15:00.000Z',
  status: 'TODO',
  reminderMinutesBefore: 15,
  reminderSentAt: null,
  assigneeId: 'member-1',
  ...overrides,
});

const selectedIds = (tasks: ReminderTaskNode[]) =>
  selectDueReminders({ tasks, now: NOW }).map(({ id }) => id);

describe('computeReminderAt', () => {
  it('is the due time minus the reminder offset', () => {
    expect(
      computeReminderAt({
        dueAt: '2026-12-05T10:15:00.000Z',
        reminderMinutesBefore: 15,
      })?.toISOString(),
    ).toBe('2026-12-05T10:00:00.000Z');
  });

  it('has no reminder without a due date or offset, or with a negative offset', () => {
    expect(
      computeReminderAt({ dueAt: null, reminderMinutesBefore: 15 }),
    ).toBeNull();
    expect(
      computeReminderAt({
        dueAt: '2026-12-05T10:15:00.000Z',
        reminderMinutesBefore: null,
      }),
    ).toBeNull();
    expect(
      computeReminderAt({
        dueAt: '2026-12-05T10:15:00.000Z',
        reminderMinutesBefore: -5,
      }),
    ).toBeNull();
  });
});

describe('selectDueReminders', () => {
  it('picks a reminder whose time is now', () => {
    expect(selectedIds([task({})])).toEqual(['task-1']);
  });

  it('leaves a reminder whose time is still ahead', () => {
    expect(selectedIds([task({ dueAt: '2026-12-05T10:20:00.000Z' })])).toEqual(
      [],
    );
  });

  it('still sends reminders a late or skipped run missed, within the lookback', () => {
    expect(
      selectedIds([
        task({ id: 'late', dueAt: '2026-12-05T09:52:00.000Z' }),
        task({ id: 'skipped-runs', dueAt: '2026-12-05T09:16:00.000Z' }),
      ]),
    ).toEqual(['late', 'skipped-runs']);
  });

  it('drops reminders older than the lookback cap', () => {
    expect(selectedIds([task({ dueAt: '2026-12-05T09:14:00.000Z' })])).toEqual(
      [],
    );
  });

  it('skips tasks already reminded, done, unassigned or without a reminder', () => {
    expect(
      selectedIds([
        task({ id: 'sent', reminderSentAt: '2026-12-05T09:59:00.000Z' }),
        task({ id: 'done', status: 'DONE' }),
        task({ id: 'unassigned', assigneeId: null }),
        task({ id: 'no-reminder', reminderMinutesBefore: null }),
      ]),
    ).toEqual([]);
  });
});

describe('buildDueReminderFilter', () => {
  it('reads unsent open reminders due between the lookback and the largest offset', () => {
    const filter = buildDueReminderFilter(NOW) as { and: unknown[] };

    expect(filter.and).toContainEqual({ reminderSentAt: { is: 'NULL' } });
    expect(filter.and).toContainEqual({
      dueAt: { gte: '2026-12-05T09:00:00.000Z' },
    });
    expect(filter.and).toContainEqual({
      dueAt: { lte: '2026-12-12T10:00:00.000Z' },
    });
  });
});
