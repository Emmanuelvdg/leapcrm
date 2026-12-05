import { type CoreApiClient } from 'twenty-client-sdk/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  recomputeAllTaskRollups,
  recomputeTaskRollups,
} from 'src/utils/recompute-task-rollups';

const NOW = new Date('2026-12-04T12:00:00.000Z');

const queryMock = vi.fn();
const mutationMock = vi.fn();
const client = {
  query: queryMock,
  mutation: mutationMock,
} as unknown as CoreApiClient;

const connection = (connectionName: string, nodes: unknown[]) => ({
  [connectionName]: {
    edges: nodes.map((node) => ({ node })),
    pageInfo: { hasNextPage: false, endCursor: null },
  },
});

const writes = () =>
  mutationMock.mock.calls.map(([mutation]) => {
    const [mutationName, { __args }] = Object.entries(mutation)[0] as [
      string,
      { __args: { filter: { id: { in: string[] } }; data: unknown } },
    ];

    return { mutationName, ids: __args.filter.id.in, data: __args.data };
  });

beforeEach(() => {
  queryMock.mockReset();
  mutationMock.mockReset();
  mutationMock.mockResolvedValue({});
});

describe('recomputeTaskRollups', () => {
  it('re-reads the person and its tasks and writes counts that skip deleted and completed tasks', async () => {
    queryMock
      .mockResolvedValueOnce(
        connection('people', [
          {
            id: 'person-1',
            openTaskCount: 5,
            overdueTaskCount: 2,
            nextTaskDueAt: null,
          },
        ]),
      )
      .mockResolvedValueOnce(
        connection('taskTargets', [
          {
            targetPersonId: 'person-1',
            task: {
              id: 'task-open-overdue',
              status: 'TODO',
              dueAt: '2026-12-01T00:00:00.000Z',
              deletedAt: null,
            },
          },
          {
            targetPersonId: 'person-1',
            task: {
              id: 'task-open-upcoming',
              status: 'IN_PROGRESS',
              dueAt: '2026-12-10T00:00:00.000Z',
              deletedAt: null,
            },
          },
          {
            targetPersonId: 'person-1',
            task: {
              id: 'task-done',
              status: 'DONE',
              dueAt: '2026-12-01T00:00:00.000Z',
              deletedAt: null,
            },
          },
          {
            targetPersonId: 'person-1',
            task: {
              id: 'task-deleted',
              status: 'TODO',
              dueAt: '2026-12-01T00:00:00.000Z',
              deletedAt: '2026-12-03T00:00:00.000Z',
            },
          },
          { targetPersonId: 'person-1', task: null },
        ]),
      );

    const result = await recomputeTaskRollups({
      client,
      target: 'person',
      targetIds: ['person-1'],
      now: NOW,
    });

    expect(result).toEqual({ updatedCount: 1, isComplete: true });
    expect(writes()).toEqual([
      {
        mutationName: 'updatePeople',
        ids: ['person-1'],
        data: {
          openTaskCount: 2,
          overdueTaskCount: 1,
          nextTaskDueAt: '2026-12-10T00:00:00.000Z',
        },
      },
    ]);
  });

  it('resets a company whose last task was completed', async () => {
    queryMock
      .mockResolvedValueOnce(
        connection('companies', [
          {
            id: 'company-1',
            openTaskCount: 1,
            overdueTaskCount: 0,
            nextTaskDueAt: '2026-12-10T00:00:00.000Z',
          },
        ]),
      )
      .mockResolvedValueOnce(
        connection('taskTargets', [
          {
            targetCompanyId: 'company-1',
            task: {
              id: 'task-1',
              status: 'DONE',
              dueAt: '2026-12-10T00:00:00.000Z',
              deletedAt: null,
            },
          },
        ]),
      );

    await recomputeTaskRollups({
      client,
      target: 'company',
      targetIds: ['company-1'],
      now: NOW,
    });

    expect(writes()).toEqual([
      {
        mutationName: 'updateCompanies',
        ids: ['company-1'],
        data: { openTaskCount: 0, overdueTaskCount: 0, nextTaskDueAt: null },
      },
    ]);
  });

  it('does not write when the stored counts are already current', async () => {
    queryMock
      .mockResolvedValueOnce(
        connection('people', [
          {
            id: 'person-1',
            openTaskCount: 1,
            overdueTaskCount: 0,
            nextTaskDueAt: '2026-12-10T00:00:00Z',
          },
        ]),
      )
      .mockResolvedValueOnce(
        connection('taskTargets', [
          {
            targetPersonId: 'person-1',
            task: {
              id: 'task-1',
              status: 'TODO',
              dueAt: '2026-12-10T00:00:00.000Z',
              deletedAt: null,
            },
          },
        ]),
      );

    const result = await recomputeTaskRollups({
      client,
      target: 'person',
      targetIds: ['person-1'],
      now: NOW,
    });

    expect(result).toEqual({ updatedCount: 0, isComplete: true });
    expect(mutationMock).not.toHaveBeenCalled();
  });

  it('skips ids of records that no longer exist', async () => {
    queryMock.mockResolvedValueOnce(connection('people', []));

    await recomputeTaskRollups({
      client,
      target: 'person',
      targetIds: ['deleted-person'],
      now: NOW,
    });

    expect(queryMock).toHaveBeenCalledTimes(1);
    expect(mutationMock).not.toHaveBeenCalled();
  });
});

describe('recomputeAllTaskRollups', () => {
  it('resets records that still show tasks but are no longer linked to any', async () => {
    queryMock.mockImplementation(async (query: Record<string, unknown>) => {
      const [connectionName, { __args }] = Object.entries(query)[0] as [
        string,
        { __args: { filter: Record<string, unknown> } },
      ];

      if (connectionName === 'taskTargets') {
        return connection('taskTargets', []);
      }

      // Stale-record scan, then the re-read by id.
      if (connectionName === 'people') {
        return 'or' in __args.filter
          ? connection('people', [{ id: 'person-stale' }])
          : connection('people', [
              {
                id: 'person-stale',
                openTaskCount: 3,
                overdueTaskCount: 1,
                nextTaskDueAt: null,
              },
            ]);
      }

      return connection(connectionName, []);
    });

    const result = await recomputeAllTaskRollups({ client, now: NOW });

    expect(result).toEqual({ updatedCount: 1, isComplete: true });
    expect(writes()).toEqual([
      {
        mutationName: 'updatePeople',
        ids: ['person-stale'],
        data: { openTaskCount: 0, overdueTaskCount: 0, nextTaskDueAt: null },
      },
    ]);
  });
});

describe('recomputeTaskRollups batching and time budget', () => {
  const peopleWithStaleCounts = (ids: string[]) =>
    connection(
      'people',
      ids.map((id) => ({
        id,
        openTaskCount: 4,
        overdueTaskCount: 0,
        nextTaskDueAt: null,
      })),
    );

  it('writes records receiving identical counts with one update-many call', async () => {
    queryMock
      .mockResolvedValueOnce(
        peopleWithStaleCounts(['person-1', 'person-2', 'person-3']),
      )
      .mockResolvedValueOnce(
        connection('taskTargets', [
          {
            targetPersonId: 'person-3',
            task: {
              id: 'task-1',
              status: 'TODO',
              dueAt: null,
              deletedAt: null,
            },
          },
        ]),
      );

    const result = await recomputeTaskRollups({
      client,
      target: 'person',
      targetIds: ['person-1', 'person-2', 'person-3'],
      now: NOW,
    });

    expect(result).toEqual({ updatedCount: 3, isComplete: true });
    expect(writes()).toEqual([
      {
        mutationName: 'updatePeople',
        ids: ['person-1', 'person-2'],
        data: { openTaskCount: 0, overdueTaskCount: 0, nextTaskDueAt: null },
      },
      {
        mutationName: 'updatePeople',
        ids: ['person-3'],
        data: { openTaskCount: 1, overdueTaskCount: 0, nextTaskDueAt: null },
      },
    ]);
  });

  it('stops at the deadline and reports the run as incomplete', async () => {
    const result = await recomputeTaskRollups({
      client,
      target: 'person',
      targetIds: ['person-1'],
      now: NOW,
      deadlineAt: Date.now() - 1,
    });

    expect(result).toEqual({ updatedCount: 0, isComplete: false });
    expect(queryMock).not.toHaveBeenCalled();
    expect(mutationMock).not.toHaveBeenCalled();
  });

  it('keeps the chunk written before the deadline and leaves the rest', async () => {
    const deadlineAt = Date.now() + 60_000;
    const firstChunkIds = Array.from(
      { length: 200 },
      (_, index) => `person-${index}`,
    );

    queryMock.mockImplementation(
      async (query: Record<string, { __args: { filter: unknown } }>) => {
        const [connectionName, { __args }] = Object.entries(query)[0];

        if (connectionName === 'taskTargets') {
          return connection('taskTargets', []);
        }

        return peopleWithStaleCounts(
          (__args.filter as { id: { in: string[] } }).id.in,
        );
      },
    );
    mutationMock.mockImplementation(async () => {
      vi.setSystemTime(deadlineAt + 1);

      return {};
    });
    vi.useFakeTimers({ toFake: ['Date'] });

    try {
      const result = await recomputeTaskRollups({
        client,
        target: 'person',
        targetIds: [...firstChunkIds, 'person-200'],
        now: NOW,
        deadlineAt,
      });

      expect(result).toEqual({ updatedCount: 200, isComplete: false });
      expect(writes()).toHaveLength(1);
      expect(writes()[0].ids).toEqual(firstChunkIds);
    } finally {
      vi.useRealTimers();
    }
  });
});
