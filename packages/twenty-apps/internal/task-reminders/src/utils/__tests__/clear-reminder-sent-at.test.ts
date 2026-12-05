import { type CoreApiClient } from 'twenty-client-sdk/core';
import { describe, expect, it, vi } from 'vitest';

import {
  clearReminderSentAtOnReminderTimeChange,
  hasReminderTimeChanged,
  shouldClearReminderSentAt,
} from 'src/utils/clear-reminder-sent-at';

const createClient = (current: unknown) => {
  const query = vi.fn().mockResolvedValue({
    tasks: { edges: current ? [{ node: current }] : [] },
  });
  const mutation = vi.fn().mockResolvedValue({});

  return {
    client: { query, mutation } as unknown as CoreApiClient,
    query,
    mutation,
  };
};

const before = {
  dueAt: '2026-12-05T10:00:00.000Z',
  reminderMinutesBefore: 15,
};

describe('hasReminderTimeChanged', () => {
  it('is true when the due date moves or the offset changes', () => {
    expect(
      hasReminderTimeChanged({
        before,
        after: { ...before, dueAt: '2026-12-06T10:00:00.000Z' },
      }),
    ).toBe(true);
    expect(
      hasReminderTimeChanged({
        before,
        after: { ...before, reminderMinutesBefore: 60 },
      }),
    ).toBe(true);
  });

  it('is false when neither changed', () => {
    expect(hasReminderTimeChanged({ before, after: { ...before } })).toBe(
      false,
    );
  });
});

describe('shouldClearReminderSentAt', () => {
  it('clears a reminder sent before the change', () => {
    expect(
      shouldClearReminderSentAt({
        reminderSentAt: '2026-12-05T09:45:00.000Z',
        changedAt: '2026-12-05T09:50:00.000Z',
      }),
    ).toBe(true);
  });

  it('keeps a reminder sent after the change, which already used the new time', () => {
    expect(
      shouldClearReminderSentAt({
        reminderSentAt: '2026-12-05T09:55:00.000Z',
        changedAt: '2026-12-05T09:50:00.000Z',
      }),
    ).toBe(false);
  });
});

describe('clearReminderSentAtOnReminderTimeChange', () => {
  it('clears reminderSentAt when the due date changes, only while it is unchanged since read', async () => {
    const { client, mutation } = createClient({
      id: 'task-1',
      reminderSentAt: '2026-12-05T09:45:00.000Z',
    });

    const cleared = await clearReminderSentAtOnReminderTimeChange({
      client,
      taskId: 'task-1',
      before,
      after: {
        ...before,
        dueAt: '2026-12-06T10:00:00.000Z',
        updatedAt: '2026-12-05T09:50:00.000Z',
      },
    });

    expect(cleared).toBe(true);
    expect(mutation.mock.calls[0][0].updateTasks.__args).toEqual({
      data: { reminderSentAt: null },
      filter: {
        id: { eq: 'task-1' },
        reminderSentAt: { eq: '2026-12-05T09:45:00.000Z' },
      },
    });
  });

  it('does nothing when the reminder time did not change', async () => {
    const { client, query, mutation } = createClient({
      id: 'task-1',
      reminderSentAt: '2026-12-05T09:45:00.000Z',
    });

    await clearReminderSentAtOnReminderTimeChange({
      client,
      taskId: 'task-1',
      before,
      after: { ...before },
    });

    expect(query).not.toHaveBeenCalled();
    expect(mutation).not.toHaveBeenCalled();
  });

  it('does not write when no reminder was sent', async () => {
    const { client, mutation } = createClient({
      id: 'task-1',
      reminderSentAt: null,
    });

    await clearReminderSentAtOnReminderTimeChange({
      client,
      taskId: 'task-1',
      before,
      after: { ...before, dueAt: '2026-12-06T10:00:00.000Z' },
    });

    expect(mutation).not.toHaveBeenCalled();
  });
});
