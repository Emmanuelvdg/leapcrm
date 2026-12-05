import { defineLogicFunction } from 'twenty-sdk/define';
import { type DatabaseEventPayload } from 'twenty-sdk/logic-function';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { TASK_CHANGED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  fetchTaskTargetIdsForTask,
  recomputeTaskRollupsForIds,
} from 'src/utils/recompute-task-rollups';
import { computeDeadlineAt } from 'src/utils/time-budget';

type TaskSnapshot = { id?: string | null };

type TaskEvent = DatabaseEventPayload<{
  recordId?: string;
  properties: {
    before?: TaskSnapshot;
    after?: TaskSnapshot;
    updatedFields?: string[];
  };
}>;

const TIMEOUT_SECONDS = 60;

const ROLLUP_TASK_FIELDS = ['status', 'dueAt', 'deletedAt'];

const handler = async (event: TaskEvent): Promise<object> => {
  const action = event.name.split('.')[1];
  const updatedFields = event.properties.updatedFields ?? [];

  if (
    action === 'updated' &&
    !updatedFields.some((field) => ROLLUP_TASK_FIELDS.includes(field))
  ) {
    return { skipped: true, reason: 'no status or due date change' };
  }

  const taskId =
    event.recordId ?? event.properties.after?.id ?? event.properties.before?.id;

  if (!taskId) {
    return { skipped: true, reason: 'no task id' };
  }

  const client = new CoreApiClient();
  const deadlineAt = computeDeadlineAt({ timeoutSeconds: TIMEOUT_SECONDS });
  const ids = await fetchTaskTargetIdsForTask({ client, taskId, deadlineAt });

  return {
    ...ids,
    ...(await recomputeTaskRollupsForIds({
      client,
      ids,
      now: new Date(),
      deadlineAt,
    })),
  };
};

// The rollup fields live on person and company, so writing them never
// retriggers this task listener.
export default defineLogicFunction({
  universalIdentifier: TASK_CHANGED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'on-task-changed',
  description:
    'Recounts open and overdue tasks on the people and companies linked to a task when it is created, completed, rescheduled, deleted or restored.',
  timeoutSeconds: TIMEOUT_SECONDS,
  databaseEventTriggerSettings: {
    eventName: 'task.*',
  },
  handler,
});
