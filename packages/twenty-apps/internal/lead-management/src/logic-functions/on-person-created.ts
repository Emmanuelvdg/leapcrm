import {
  defineLogicFunction,
  type ObjectRecordCreateEvent,
} from 'twenty-sdk/define';
import { type DatabaseEventPayload } from 'twenty-sdk/logic-function';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { PERSON_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  computeLeadStatusUpdateOnCreate,
  type PersonLeadFields,
} from 'src/utils/compute-lead-status-update';
import { updatePersonLeadFields } from 'src/utils/update-person-lead-fields';

const handler = async (
  event: DatabaseEventPayload<ObjectRecordCreateEvent<PersonLeadFields>>,
): Promise<void> => {
  const personId = event.properties.after?.id ?? event.recordId;

  if (!personId) {
    return;
  }

  const data = computeLeadStatusUpdateOnCreate({
    person: event.properties.after ?? {},
    now: new Date(),
  });

  if (!data) {
    return;
  }

  await updatePersonLeadFields({
    client: new CoreApiClient(),
    personId,
    data,
  });
};

export default defineLogicFunction({
  universalIdentifier: PERSON_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'on-person-created',
  description:
    'Gives a new person the lead status New (unless they came from email or calendar sync) and starts the status clock.',
  timeoutSeconds: 30,
  databaseEventTriggerSettings: {
    eventName: 'person.created',
  },
  handler,
});
