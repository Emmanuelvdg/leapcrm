import { type CoreApiClient } from 'twenty-client-sdk/core';

import {
  computeLeadStatusUpdateOnCreate,
  computeLeadStatusUpdateOnUpdate,
  type PersonLeadFields,
} from 'src/utils/compute-lead-status-update';
import { executeWithRetry } from 'src/utils/execute-with-retry';
import { updatePersonLeadFields } from 'src/utils/update-person-lead-fields';

type CurrentPersonLeadFields = {
  leadStatus: string | null;
  leadStatusChangedAt: string | null;
};

const fetchCurrentPersonLeadFields = async ({
  client,
  personId,
  deadlineAt,
}: {
  client: CoreApiClient;
  personId: string;
  deadlineAt?: number;
}): Promise<CurrentPersonLeadFields | null> => {
  // The generated client only knows these fields once the app is installed.
  const selection: Record<string, unknown> = {
    id: true,
    leadStatus: true,
    leadStatusChangedAt: true,
  };
  const response = (await executeWithRetry(
    () =>
      client.query({
        people: {
          __args: { filter: { id: { eq: personId } }, first: 1 },
          edges: { node: selection },
        },
      } as Parameters<CoreApiClient['query']>[0]),
    { deadlineAt },
  )) as {
    people?: { edges: { node: Partial<CurrentPersonLeadFields> }[] };
  };
  const person = response.people?.edges[0]?.node;

  if (!person) {
    return null;
  }

  return {
    leadStatus: person.leadStatus || null,
    leadStatusChangedAt: person.leadStatusChangedAt || null,
  };
};

const toEventDate = (value: string | null | undefined, fallback: Date) => {
  const date = value ? new Date(value) : null;

  return date && !Number.isNaN(date.getTime()) ? date : fallback;
};

// Jobs can run late or out of order, so the event snapshot may be stale:
// decide from the person's current values and stamp the time of the event
// itself, so the newest change wins whichever job runs last.
export const syncLeadStatusOnPersonCreated = async ({
  client,
  personId,
  person,
  now,
  deadlineAt,
}: {
  client: CoreApiClient;
  personId: string;
  person: PersonLeadFields;
  now: Date;
  deadlineAt?: number;
}): Promise<void> => {
  const current = await fetchCurrentPersonLeadFields({
    client,
    personId,
    deadlineAt,
  });

  if (!current) {
    return;
  }

  const data = computeLeadStatusUpdateOnCreate({
    person: { ...person, ...current },
    now: toEventDate(person.createdAt, now),
  });

  if (data) {
    await updatePersonLeadFields({ client, personId, data, deadlineAt });
  }
};

export const syncLeadStatusOnLeadStatusChanged = async ({
  client,
  personId,
  before,
  after,
  now,
  deadlineAt,
}: {
  client: CoreApiClient;
  personId: string;
  before: PersonLeadFields | null | undefined;
  after: PersonLeadFields | null | undefined;
  now: Date;
  deadlineAt?: number;
}): Promise<void> => {
  const data = computeLeadStatusUpdateOnUpdate({
    before,
    after,
    now: toEventDate(after?.updatedAt, now),
  });

  if (!data) {
    return;
  }

  const current = await fetchCurrentPersonLeadFields({
    client,
    personId,
    deadlineAt,
  });

  if (!current) {
    return;
  }

  if (
    current.leadStatusChangedAt &&
    toEventDate(current.leadStatusChangedAt, now).getTime() >=
      new Date(data.leadStatusChangedAt).getTime()
  ) {
    return;
  }

  await updatePersonLeadFields({ client, personId, data, deadlineAt });
};
