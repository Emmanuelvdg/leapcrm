import { type CoreApiClient } from 'twenty-client-sdk/core';

import { type FollowUpWriteResult } from 'src/utils/follow-up-records';
import { getNotContactedAfterHours } from 'src/utils/get-not-contacted-after-hours';
import {
  recomputeAllTaskRollups,
  recomputeTaskRollupsWithPassedDueDates,
} from 'src/utils/recompute-task-rollups';
import { syncAllPeopleContactFields } from 'src/utils/sync-person-contact-fields';

export type FollowUpStepResult = FollowUpWriteResult | { error: string };

export type FollowUpRefreshResult = {
  taskRollups: FollowUpStepResult;
  contactFields: FollowUpStepResult;
};

// Task rollups get this share of the time left so the contact-field step,
// usually a single scan, still runs when the rollups hit the deadline.
const TASK_ROLLUPS_TIME_SHARE = 0.75;

// Each step fails on its own: the contact fields need the Last contact app,
// and either step can run out of rate-limit retries.
const runStepSafely = async (
  step: () => Promise<FollowUpWriteResult>,
): Promise<FollowUpStepResult> => {
  try {
    return await step();
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
};

const runFollowUpSteps = async ({
  client,
  now,
  deadlineAt,
  recomputeTaskRollups,
}: {
  client: CoreApiClient;
  now: Date;
  deadlineAt: number;
  recomputeTaskRollups: (args: {
    client: CoreApiClient;
    now: Date;
    deadlineAt: number;
  }) => Promise<FollowUpWriteResult>;
}): Promise<FollowUpRefreshResult> => {
  const startedAt = Date.now();
  const taskRollupsDeadlineAt =
    startedAt + (deadlineAt - startedAt) * TASK_ROLLUPS_TIME_SHARE;

  const taskRollups = await runStepSafely(() =>
    recomputeTaskRollups({ client, now, deadlineAt: taskRollupsDeadlineAt }),
  );
  const contactFields = await runStepSafely(() =>
    syncAllPeopleContactFields({
      client,
      notContactedAfterHours: getNotContactedAfterHours(),
      now,
      deadlineAt,
    }),
  );

  return { taskRollups, contactFields };
};

export const runHourlyFollowUpRefresh = async ({
  client,
  now,
  deadlineAt,
}: {
  client: CoreApiClient;
  now: Date;
  deadlineAt: number;
}): Promise<FollowUpRefreshResult> =>
  runFollowUpSteps({
    client,
    now,
    deadlineAt,
    recomputeTaskRollups: recomputeTaskRollupsWithPassedDueDates,
  });

export const runFullFollowUpRecompute = async ({
  client,
  now,
  deadlineAt,
}: {
  client: CoreApiClient;
  now: Date;
  deadlineAt: number;
}): Promise<FollowUpRefreshResult> =>
  runFollowUpSteps({
    client,
    now,
    deadlineAt,
    recomputeTaskRollups: recomputeAllTaskRollups,
  });
