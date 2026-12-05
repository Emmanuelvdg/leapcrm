import {
  defineLogicFunction,
  type ObjectRecordCreateEvent,
} from 'twenty-sdk/define';
import { type DatabaseEventPayload } from 'twenty-sdk/logic-function';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { PERSON_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type PersonLeadFields } from 'src/utils/compute-lead-status-update';
import { syncLeadStatusOnPersonCreated } from 'src/utils/sync-person-lead-status';
import { computeDeadlineAt } from 'src/utils/time-budget';

const TIMEOUT_SECONDS = 30;

const handler = async (
  event: DatabaseEventPayload<ObjectRecordCreateEvent<PersonLeadFields>>,
): Promise<void> => {
  const personId = event.properties.after?.id ?? event.recordId;

  if (!personId) {
    return;
  }

  await syncLeadStatusOnPersonCreated({
    client: new CoreApiClient(),
    personId,
    person: event.properties.after ?? {},
    now: new Date(),
    deadlineAt: computeDeadlineAt({ timeoutSeconds: TIMEOUT_SECONDS }),
  });
};

export default defineLogicFunction({
  universalIdentifier: PERSON_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'on-person-created',
  description:
    'Gives a new person the lead status New (unless they came from email or calendar sync) and starts the status clock.',
  timeoutSeconds: TIMEOUT_SECONDS,
  databaseEventTriggerSettings: {
    eventName: 'person.created',
  },
  handler,
});
