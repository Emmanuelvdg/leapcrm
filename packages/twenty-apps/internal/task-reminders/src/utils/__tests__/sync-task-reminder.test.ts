import { type CoreApiClient } from 'twenty-client-sdk/core';
import { describe, expect, it, vi } from 'vitest';

import { DEFAULT_REMINDER_MINUTES_BY_TASK_TYPE } from 'src/constants/reminder-settings';
import {
  syncTaskReminderOnTaskCreated,
  syncTaskReminderOnTaskTypeUpdated,
} from 'src/utils/sync-task-reminder';

const reminderMinutesByTaskType = DEFAULT_REMINDER_MINUTES_BY_TASK_TYPE;

const createClient = (currentTask: unknown) => {
  const query = vi.fn().mockResolvedValue({
    tasks: { edges: currentTask ? [{ node: currentTask }] : [] },
  });
  const mutation = vi.fn().mockResolvedValue({});

  return {
    client: { query, mutation } as unknown as CoreApiClient,
    mutation,
  };
};

const writtenData = (mutation: ReturnType<typeof vi.fn>) =>
  mutation.mock.calls[0]?.[0]?.updateTasks?.__args?.data;

const writeFilter = (mutation: ReturnType<typeof vi.fn>) =>
  mutation.mock.calls[0]?.[0]?.updateTasks?.__args?.filter;

describe('syncTaskReminderOnTaskCreated', () => {
  it('gives a new task without a reminder the default of its type', async () => {
    const { client, mutation } = createClient({
      id: 'task-1',
      taskType: 'MEETING',
      reminderMinutesBefore: null,
    });

    await syncTaskReminderOnTaskCreated({
      client,
      taskId: 'task-1',
      reminderMinutesByTaskType,
    });

    expect(writtenData(mutation)).toEqual({ reminderMinutesBefore: 30 });
  });

  it('only writes while the task still has the type and reminder it read', async () => {
    const { client, mutation } = createClient({
      id: 'task-1',
      taskType: 'MEETING',
      reminderMinutesBefore: null,
    });

    await syncTaskReminderOnTaskCreated({
      client,
      taskId: 'task-1',
      reminderMinutesByTaskType,
    });

    expect(writeFilter(mutation)).toEqual({
      id: { eq: 'task-1' },
      taskType: { eq: 'MEETING' },
      reminderMinutesBefore: { is: 'NULL' },
    });
  });

  it('does not overwrite a reminder the rep set before the delayed job ran', async () => {
    const { client, mutation } = createClient({
      id: 'task-1',
      taskType: 'MEETING',
      reminderMinutesBefore: 5,
    });

    await syncTaskReminderOnTaskCreated({
      client,
      taskId: 'task-1',
      reminderMinutesByTaskType,
    });

    expect(mutation).not.toHaveBeenCalled();
  });

  it('uses the current type when the rep changed it before the job ran', async () => {
    const { client, mutation } = createClient({
      id: 'task-1',
      taskType: 'SITE_VISIT',
      reminderMinutesBefore: null,
    });

    await syncTaskReminderOnTaskCreated({
      client,
      taskId: 'task-1',
      reminderMinutesByTaskType,
    });

    expect(writtenData(mutation)).toEqual({ reminderMinutesBefore: 60 });
  });

  it('does nothing when the task no longer exists', async () => {
    const { client, mutation } = createClient(null);

    await syncTaskReminderOnTaskCreated({
      client,
      taskId: 'task-1',
      reminderMinutesByTaskType,
    });

    expect(mutation).not.toHaveBeenCalled();
  });
});

describe('syncTaskReminderOnTaskTypeUpdated', () => {
  it('moves the reminder to the default of the new type', async () => {
    const { client, mutation } = createClient({
      id: 'task-1',
      taskType: 'MEETING',
      reminderMinutesBefore: 15,
    });

    await syncTaskReminderOnTaskTypeUpdated({
      client,
      taskId: 'task-1',
      before: { taskType: 'CALL', reminderMinutesBefore: 15 },
      after: { taskType: 'MEETING', reminderMinutesBefore: 15 },
      reminderMinutesByTaskType,
    });

    expect(writtenData(mutation)).toEqual({ reminderMinutesBefore: 30 });
    expect(writeFilter(mutation)).toEqual({
      id: { eq: 'task-1' },
      taskType: { eq: 'MEETING' },
      reminderMinutesBefore: { eq: 15 },
    });
  });

  it('does not overwrite a reminder the rep set after the type change', async () => {
    const { client, mutation } = createClient({
      id: 'task-1',
      taskType: 'MEETING',
      reminderMinutesBefore: 5,
    });

    await syncTaskReminderOnTaskTypeUpdated({
      client,
      taskId: 'task-1',
      before: { taskType: 'CALL', reminderMinutesBefore: 15 },
      after: { taskType: 'MEETING', reminderMinutesBefore: 15 },
      reminderMinutesByTaskType,
    });

    expect(mutation).not.toHaveBeenCalled();
  });

  it('does not apply a stale type when the rep changed the type back', async () => {
    const { client, mutation } = createClient({
      id: 'task-1',
      taskType: 'CALL',
      reminderMinutesBefore: 15,
    });

    await syncTaskReminderOnTaskTypeUpdated({
      client,
      taskId: 'task-1',
      before: { taskType: 'CALL', reminderMinutesBefore: 15 },
      after: { taskType: 'MEETING', reminderMinutesBefore: 15 },
      reminderMinutesByTaskType,
    });

    expect(mutation).not.toHaveBeenCalled();
  });

  it('does nothing when the task no longer exists', async () => {
    const { client, mutation } = createClient(null);

    await syncTaskReminderOnTaskTypeUpdated({
      client,
      taskId: 'task-1',
      before: { taskType: 'CALL', reminderMinutesBefore: 15 },
      after: { taskType: 'MEETING', reminderMinutesBefore: 15 },
      reminderMinutesByTaskType,
    });

    expect(mutation).not.toHaveBeenCalled();
  });
});
