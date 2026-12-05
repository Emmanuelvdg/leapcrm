import { type CoreApiClient } from 'twenty-client-sdk/core';

import { getNotContactedAfterHours } from 'src/utils/get-not-contacted-after-hours';
import {
  recomputeAllTaskRollups,
  recomputeTaskRollupsWithPassedDueDates,
} from 'src/utils/recompute-task-rollups';
import { syncAllPeopleContactFields } from 'src/utils/sync-person-contact-fields';

export type FollowUpRefreshResult = {
  taskRollupsUpdatedCount: number;
  contactFieldsUpdatedCount: number | null;
  contactFieldsError?: string;
};

// The contact fields read lastContactAt and lastOutboundAt from the Last
// contact app; without it that step fails on its own and task rollups still
// run.
const syncContactFieldsSafely = async ({
  client,
  now,
}: {
  client: CoreApiClient;
  now: Date;
}): Promise<
  Pick<
    FollowUpRefreshResult,
    'contactFieldsUpdatedCount' | 'contactFieldsError'
  >
> => {
  try {
    return {
      contactFieldsUpdatedCount: await syncAllPeopleContactFields({
        client,
        notContactedAfterHours: getNotContactedAfterHours(),
        now,
      }),
    };
  } catch (error) {
    return {
      contactFieldsUpdatedCount: null,
      contactFieldsError:
        error instanceof Error ? error.message : String(error),
    };
  }
};

export const runHourlyFollowUpRefresh = async ({
  client,
  now,
}: {
  client: CoreApiClient;
  now: Date;
}): Promise<FollowUpRefreshResult> => ({
  taskRollupsUpdatedCount: await recomputeTaskRollupsWithPassedDueDates({
    client,
    now,
  }),
  ...(await syncContactFieldsSafely({ client, now })),
});

export const runFullFollowUpRecompute = async ({
  client,
  now,
}: {
  client: CoreApiClient;
  now: Date;
}): Promise<FollowUpRefreshResult> => ({
  taskRollupsUpdatedCount: await recomputeAllTaskRollups({ client, now }),
  ...(await syncContactFieldsSafely({ client, now })),
});
