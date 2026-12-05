import { type CoreApiClient } from 'twenty-client-sdk/core';
import { describe, expect, it, vi } from 'vitest';

import {
  clearReminderSentAtOnReminderChange,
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

describe('clearReminderSentAtOnReminderChange', () => {
  it('clears reminderSentAt when the due date changes, only while it is unchanged since read', async () => {
    const { client, mutation } = createClient({
      id: 'task-1',
      reminderSentAt: '2026-12-05T09:45:00.000Z',
    });

    const cleared = await clearReminderSentAtOnReminderChange({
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

    await clearReminderSentAtOnReminderChange({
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

    await clearReminderSentAtOnReminderChange({
      client,
      taskId: 'task-1',
      before,
      after: { ...before, dueAt: '2026-12-06T10:00:00.000Z' },
    });

    expect(mutation).not.toHaveBeenCalled();
  });

  it('re-arms the reminder for the new assignee when a task is reassigned after it was sent', async () => {
    const { client, mutation } = createClient({
      id: 'task-1',
      reminderSentAt: '2026-12-05T09:45:00.000Z',
    });

    const cleared = await clearReminderSentAtOnReminderChange({
      client,
      taskId: 'task-1',
      before: { ...before, assigneeId: 'member-1' },
      after: {
        ...before,
        assigneeId: 'member-2',
        updatedAt: '2026-12-05T09:50:00.000Z',
      },
    });

    expect(cleared).toBe(true);
    expect(mutation.mock.calls[0][0].updateTasks.__args.data).toEqual({
      reminderSentAt: null,
    });
  });

  it('keeps a reminder sent to the new assignee after the reassignment', async () => {
    const { client, mutation } = createClient({
      id: 'task-1',
      reminderSentAt: '2026-12-05T09:55:00.000Z',
    });

    const cleared = await clearReminderSentAtOnReminderChange({
      client,
      taskId: 'task-1',
      before: { ...before, assigneeId: 'member-1' },
      after: {
        ...before,
        assigneeId: 'member-2',
        updatedAt: '2026-12-05T09:50:00.000Z',
      },
    });

    expect(cleared).toBe(false);
    expect(mutation).not.toHaveBeenCalled();
  });

  it('does nothing when the assignee and reminder time are unchanged', async () => {
    const { client, query } = createClient({
      id: 'task-1',
      reminderSentAt: '2026-12-05T09:45:00.000Z',
    });

    await clearReminderSentAtOnReminderChange({
      client,
      taskId: 'task-1',
      before: { ...before, assigneeId: 'member-1' },
      after: { ...before, assigneeId: 'member-1' },
    });

    expect(query).not.toHaveBeenCalled();
  });
});
