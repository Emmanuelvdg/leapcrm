import {
  defineLogicFunction,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/define';
import { type DatabaseEventPayload } from 'twenty-sdk/logic-function';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { LEAD_STATUS_CHANGED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type PersonLeadFields } from 'src/utils/compute-lead-status-update';
import { syncLeadStatusOnLeadStatusChanged } from 'src/utils/sync-person-lead-status';
import { computeDeadlineAt } from 'src/utils/time-budget';

const TIMEOUT_SECONDS = 30;

const handler = async (
  event: DatabaseEventPayload<ObjectRecordUpdateEvent<PersonLeadFields>>,
): Promise<void> => {
  const personId = event.properties.after?.id ?? event.recordId;

  if (!personId) {
    return;
  }

  await syncLeadStatusOnLeadStatusChanged({
    client: new CoreApiClient(),
    personId,
    before: event.properties.before,
    after: event.properties.after,
    now: new Date(),
    deadlineAt: computeDeadlineAt({ timeoutSeconds: TIMEOUT_SECONDS }),
  });
};

// Only leadStatus is watched: leadStatusChangedAt, which this function
// writes, is not in the list, so its own update never retriggers it.
export default defineLogicFunction({
  universalIdentifier: LEAD_STATUS_CHANGED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'on-lead-status-changed',
  description: 'Records when a lead status changes in Lead status changed.',
  timeoutSeconds: TIMEOUT_SECONDS,
  databaseEventTriggerSettings: {
    eventName: 'person.updated',
    updatedFields: ['leadStatus'],
  },
  handler,
});
