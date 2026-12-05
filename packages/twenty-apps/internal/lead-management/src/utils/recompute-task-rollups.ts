import { type CoreApiClient } from 'twenty-client-sdk/core';

import {
  computeFollowUpRollup,
  type FollowUpRollup,
  type FollowUpTask,
  isSameFollowUpRollup,
} from 'src/utils/compute-follow-up-rollup';
import {
  chunk,
  fetchAllRecords,
  QUERY_MAX_RECORDS,
  updateRecord,
} from 'src/utils/follow-up-records';

export type RollupTarget = 'person' | 'company';

const ROLLUP_TARGET_SETTINGS = {
  person: {
    connectionName: 'people',
    mutationName: 'updatePerson',
    targetIdField: 'targetPersonId',
  },
  company: {
    connectionName: 'companies',
    mutationName: 'updateCompany',
    targetIdField: 'targetCompanyId',
  },
} as const;

const ROLLUP_SELECTION = {
  id: true,
  openTaskCount: true,
  overdueTaskCount: true,
  nextTaskDueAt: true,
};

const TASK_SELECTION = {
  id: true,
  status: true,
  dueAt: true,
  deletedAt: true,
};

type RollupRecord = { id: string } & Partial<FollowUpRollup>;

type TaskTargetNode = {
  targetPersonId?: string | null;
  targetCompanyId?: string | null;
  task: FollowUpTask | null;
};

export type TaskTargetIds = { personIds: string[]; companyIds: string[] };

const unique = (ids: (string | null | undefined)[]): string[] => [
  ...new Set(ids.filter((id): id is string => Boolean(id))),
];

export const collectTaskTargetIds = (
  taskTargets: {
    targetPersonId?: string | null;
    targetCompanyId?: string | null;
  }[],
): TaskTargetIds => ({
  personIds: unique(taskTargets.map((taskTarget) => taskTarget.targetPersonId)),
  companyIds: unique(
    taskTargets.map((taskTarget) => taskTarget.targetCompanyId),
  ),
});

// Soft-deleted task targets are included: when a task is deleted its targets
// may be deleted with it, and their people and companies still need a recount.
export const fetchTaskTargetIdsForTask = async ({
  client,
  taskId,
}: {
  client: CoreApiClient;
  taskId: string;
}): Promise<TaskTargetIds> =>
  collectTaskTargetIds(
    await fetchAllRecords<TaskTargetNode>({
      client,
      connectionName: 'taskTargets',
      filter: {
        and: [
          { taskId: { eq: taskId } },
          {
            or: [
              { deletedAt: { is: 'NULL' } },
              { deletedAt: { is: 'NOT_NULL' } },
            ],
          },
        ],
      },
      selection: { id: true, targetPersonId: true, targetCompanyId: true },
    }),
  );

const fetchTasksByTargetId = async ({
  client,
  target,
  targetIds,
}: {
  client: CoreApiClient;
  target: RollupTarget;
  targetIds: string[];
}): Promise<Map<string, FollowUpTask[]>> => {
  const { targetIdField } = ROLLUP_TARGET_SETTINGS[target];
  const tasksByTargetId = new Map<string, FollowUpTask[]>();

  const taskTargets = await fetchAllRecords<TaskTargetNode>({
    client,
    connectionName: 'taskTargets',
    filter: { [targetIdField]: { in: targetIds } },
    selection: { id: true, [targetIdField]: true, task: TASK_SELECTION },
  });

  for (const taskTarget of taskTargets) {
    const targetId = taskTarget[targetIdField];

    if (!targetId || !taskTarget.task) {
      continue;
    }

    tasksByTargetId.set(targetId, [
      ...(tasksByTargetId.get(targetId) ?? []),
      taskTarget.task,
    ]);
  }

  return tasksByTargetId;
};

// Event payloads can be stale or arrive out of order, so the records and
// their tasks are always re-read before writing, and only changes are written
// to keep timelines clean and avoid retriggering other automations.
export const recomputeTaskRollups = async ({
  client,
  target,
  targetIds,
  now,
}: {
  client: CoreApiClient;
  target: RollupTarget;
  targetIds: string[];
  now: Date;
}): Promise<number> => {
  const { connectionName, mutationName } = ROLLUP_TARGET_SETTINGS[target];
  let updatedCount = 0;

  for (const targetIdsChunk of chunk(unique(targetIds), QUERY_MAX_RECORDS)) {
    const records = await fetchAllRecords<RollupRecord>({
      client,
      connectionName,
      filter: { id: { in: targetIdsChunk } },
      selection: ROLLUP_SELECTION,
    });

    if (records.length === 0) {
      continue;
    }

    const tasksByTargetId = await fetchTasksByTargetId({
      client,
      target,
      targetIds: records.map((record) => record.id),
    });

    for (const record of records) {
      const rollup = computeFollowUpRollup({
        tasks: tasksByTargetId.get(record.id) ?? [],
        now,
      });

      if (isSameFollowUpRollup(record, rollup)) {
        continue;
      }

      await updateRecord({ client, mutationName, id: record.id, data: rollup });
      updatedCount += 1;
    }
  }

  return updatedCount;
};

export const recomputeTaskRollupsForIds = async ({
  client,
  ids,
  now,
}: {
  client: CoreApiClient;
  ids: TaskTargetIds;
  now: Date;
}): Promise<number> =>
  (await recomputeTaskRollups({
    client,
    target: 'person',
    targetIds: ids.personIds,
    now,
  })) +
  (await recomputeTaskRollups({
    client,
    target: 'company',
    targetIds: ids.companyIds,
    now,
  }));

const fetchIdsWithRollup = async ({
  client,
  target,
  filter,
}: {
  client: CoreApiClient;
  target: RollupTarget;
  filter: Record<string, unknown>;
}): Promise<string[]> =>
  (
    await fetchAllRecords<{ id: string }>({
      client,
      connectionName: ROLLUP_TARGET_SETTINGS[target].connectionName,
      filter,
      selection: { id: true },
    })
  ).map((record) => record.id);

export const recomputeTaskRollupsWithPassedDueDates = async ({
  client,
  now,
}: {
  client: CoreApiClient;
  now: Date;
}): Promise<number> => {
  const filter = { nextTaskDueAt: { lt: now.toISOString() } };

  return recomputeTaskRollupsForIds({
    client,
    ids: {
      personIds: await fetchIdsWithRollup({ client, target: 'person', filter }),
      companyIds: await fetchIdsWithRollup({
        client,
        target: 'company',
        filter,
      }),
    },
    now,
  });
};

export const recomputeAllTaskRollups = async ({
  client,
  now,
}: {
  client: CoreApiClient;
  now: Date;
}): Promise<number> => {
  const linkedIds = collectTaskTargetIds(
    await fetchAllRecords<TaskTargetNode>({
      client,
      connectionName: 'taskTargets',
      filter: {
        or: [
          { targetPersonId: { is: 'NOT_NULL' } },
          { targetCompanyId: { is: 'NOT_NULL' } },
        ],
      },
      selection: { id: true, targetPersonId: true, targetCompanyId: true },
    }),
  );

  // Records whose tasks were all unlinked or destroyed still carry old
  // counts and are not reachable from any task target.
  const staleFilter = {
    or: [
      { openTaskCount: { gt: 0 } },
      { overdueTaskCount: { gt: 0 } },
      { nextTaskDueAt: { is: 'NOT_NULL' } },
    ],
  };

  return recomputeTaskRollupsForIds({
    client,
    ids: {
      personIds: unique([
        ...linkedIds.personIds,
        ...(await fetchIdsWithRollup({
          client,
          target: 'person',
          filter: staleFilter,
        })),
      ]),
      companyIds: unique([
        ...linkedIds.companyIds,
        ...(await fetchIdsWithRollup({
          client,
          target: 'company',
          filter: staleFilter,
        })),
      ]),
    },
    now,
  });
};
