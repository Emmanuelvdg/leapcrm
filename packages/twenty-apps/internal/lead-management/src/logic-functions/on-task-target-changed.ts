import { defineLogicFunction } from 'twenty-sdk/define';
import { type DatabaseEventPayload } from 'twenty-sdk/logic-function';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { TASK_TARGET_CHANGED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  collectTaskTargetIds,
  recomputeTaskRollupsForIds,
} from 'src/utils/recompute-task-rollups';
import { computeDeadlineAt } from 'src/utils/time-budget';

const TIMEOUT_SECONDS = 60;

type TaskTargetSnapshot = {
  targetPersonId?: string | null;
  targetCompanyId?: string | null;
};

type TaskTargetEvent = DatabaseEventPayload<{
  properties: { before?: TaskTargetSnapshot; after?: TaskTargetSnapshot };
}>;

// Both snapshots are used so a target moved from one record to another
// recounts both; the counts themselves are re-read from current data.
const handler = async (event: TaskTargetEvent): Promise<object> => {
  const ids = collectTaskTargetIds(
    [event.properties.before, event.properties.after].filter(
      (snapshot): snapshot is TaskTargetSnapshot => Boolean(snapshot),
    ),
  );

  if (ids.personIds.length === 0 && ids.companyIds.length === 0) {
    return { skipped: true, reason: 'not linked to a person or company' };
  }

  return {
    ...ids,
    ...(await recomputeTaskRollupsForIds({
      client: new CoreApiClient(),
      ids,
      now: new Date(),
      deadlineAt: computeDeadlineAt({ timeoutSeconds: TIMEOUT_SECONDS }),
    })),
  };
};

export default defineLogicFunction({
  universalIdentifier: TASK_TARGET_CHANGED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'on-task-target-changed',
  description:
    'Recounts open and overdue tasks on a person or company when a task is linked to or unlinked from it.',
  timeoutSeconds: TIMEOUT_SECONDS,
  databaseEventTriggerSettings: {
    eventName: 'taskTarget.*',
  },
  handler,
});
