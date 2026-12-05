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

// Evaluates the subset of the GraphQL filter syntax the reminder filter uses.
const matchesFilter = (
  record: Record<string, unknown>,
  filter: Record<string, unknown>,
): boolean =>
  Object.entries(filter).every(([key, condition]) => {
    if (key === 'and') {
      return (condition as Record<string, unknown>[]).every((part) =>
        matchesFilter(record, part),
      );
    }

    if (key === 'or') {
      return (condition as Record<string, unknown>[]).some((part) =>
        matchesFilter(record, part),
      );
    }

    const value = record[key] as string | number | null | undefined;

    return Object.entries(condition as Record<string, unknown>).every(
      ([operator, operand]) => {
        const isNull = value === null || value === undefined;
        const comparable = (input: unknown) =>
          key === 'dueAt' ? Date.parse(String(input)) : Number(input);

        switch (operator) {
          case 'is':
            return operand === 'NULL' ? isNull : !isNull;
          case 'neq':
            return value !== operand;
          case 'gte':
            return !isNull && comparable(value) >= comparable(operand);
          case 'gt':
            return !isNull && comparable(value) > comparable(operand);
          case 'lte':
            return !isNull && comparable(value) <= comparable(operand);
          default:
            throw new Error(`Unsupported operator ${operator}`);
        }
      },
    );
  });

describe('buildDueReminderFilter', () => {
  const filter = buildDueReminderFilter(NOW);

  it('reads every reminder the selection would pick, however late within the lookback', () => {
    for (const reminderMinutesBefore of [0, 15, 60, 61, 1440, 1441, 10080]) {
      for (const minutesAgo of [0, 30, 60]) {
        const dueAt = new Date(
          NOW.getTime() + (reminderMinutesBefore - minutesAgo) * 60_000,
        ).toISOString();
        const candidate = task({ dueAt, reminderMinutesBefore });

        expect(selectedIds([candidate])).toEqual(['task-1']);
        expect(matchesFilter(candidate, filter)).toBe(true);
      }
    }
  });

  it('does not read short reminders on tasks due days from now', () => {
    expect(
      matchesFilter(
        task({ dueAt: '2026-12-07T10:00:00.000Z', reminderMinutesBefore: 15 }),
        filter,
      ),
    ).toBe(false);
  });

  it('does not read reminders already sent or longer than the largest offset', () => {
    expect(
      matchesFilter(
        task({ reminderSentAt: '2026-12-05T09:50:00.000Z' }),
        filter,
      ),
    ).toBe(false);
    expect(
      matchesFilter(
        task({
          dueAt: '2026-12-12T10:01:00.000Z',
          reminderMinutesBefore: 10081,
        }),
        filter,
      ),
    ).toBe(false);
  });
});
