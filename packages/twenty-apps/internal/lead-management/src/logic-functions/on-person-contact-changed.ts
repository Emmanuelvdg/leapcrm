import {
  defineLogicFunction,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/define';
import { type DatabaseEventPayload } from 'twenty-sdk/logic-function';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { PERSON_CONTACT_CHANGED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { getNotContactedAfterHours } from 'src/utils/get-not-contacted-after-hours';
import { syncPersonContactFields } from 'src/utils/sync-person-contact-fields';

const handler = async (
  event: DatabaseEventPayload<ObjectRecordUpdateEvent<{ id?: string | null }>>,
): Promise<object> => {
  const personId = event.properties.after?.id ?? event.recordId;

  if (!personId) {
    return { skipped: true, reason: 'no person id' };
  }

  return {
    updatedCount: await syncPersonContactFields({
      client: new CoreApiClient(),
      personId,
      notContactedAfterHours: getNotContactedAfterHours(),
      now: new Date(),
    }),
  };
};

// Watches fields of the Last contact app. firstResponseMinutes and
// awaitingFirstContact, which this function writes, are not in the list, so
// its own update never retriggers it.
export default defineLogicFunction({
  universalIdentifier:
    PERSON_CONTACT_CHANGED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'on-person-contact-changed',
  description:
    'Records the first response time and clears Not contacted when the Last contact app logs a contact with a person.',
  timeoutSeconds: 30,
  databaseEventTriggerSettings: {
    eventName: 'person.updated',
    updatedFields: ['lastContactAt', 'lastOutboundAt'],
  },
  handler,
});
