import { type CoreApiClient } from 'twenty-client-sdk/core';

import {
  computeAwaitingFirstContact,
  computeFirstResponseMinutes,
} from 'src/utils/compute-follow-up-rollup';
import { fetchAllRecords, updateRecord } from 'src/utils/follow-up-records';

// lastContactAt and lastOutboundAt belong to the Last contact app.
type PersonContactNode = {
  id: string;
  createdAt: string | null;
  leadStatus: string | null;
  lastContactAt: string | null;
  lastOutboundAt: string | null;
  firstResponseMinutes: number | null;
  awaitingFirstContact: boolean | null;
};

const PERSON_CONTACT_SELECTION = {
  id: true,
  createdAt: true,
  leadStatus: true,
  lastContactAt: true,
  lastOutboundAt: true,
  firstResponseMinutes: true,
  awaitingFirstContact: true,
};

export const computePersonContactUpdate = ({
  person,
  notContactedAfterHours,
  now,
}: {
  person: PersonContactNode;
  notContactedAfterHours: number;
  now: Date;
}): Record<string, unknown> | null => {
  const data: Record<string, unknown> = {};

  // The first response is recorded once: later outbound contacts move
  // lastOutboundAt forward but must not change it.
  if (person.firstResponseMinutes === null) {
    const firstResponseMinutes = computeFirstResponseMinutes(person);

    if (firstResponseMinutes !== null) {
      data.firstResponseMinutes = firstResponseMinutes;
    }
  }

  const awaitingFirstContact = computeAwaitingFirstContact({
    leadStatus: person.leadStatus,
    lastContactAt: person.lastContactAt,
    createdAt: person.createdAt,
    notContactedAfterHours,
    now,
  });

  if (awaitingFirstContact !== Boolean(person.awaitingFirstContact)) {
    data.awaitingFirstContact = awaitingFirstContact;
  }

  return Object.keys(data).length > 0 ? data : null;
};

const syncPeopleContactFields = async ({
  client,
  filter,
  notContactedAfterHours,
  now,
}: {
  client: CoreApiClient;
  filter: Record<string, unknown>;
  notContactedAfterHours: number;
  now: Date;
}): Promise<number> => {
  // Collected before writing: updated people drop out of the filter, which
  // would shift the pages under a cursor.
  const people = await fetchAllRecords<PersonContactNode>({
    client,
    connectionName: 'people',
    filter,
    selection: PERSON_CONTACT_SELECTION,
  });
  let updatedCount = 0;

  for (const person of people) {
    const data = computePersonContactUpdate({
      person,
      notContactedAfterHours,
      now,
    });

    if (!data) {
      continue;
    }

    await updateRecord({
      client,
      mutationName: 'updatePerson',
      id: person.id,
      data,
    });
    updatedCount += 1;
  }

  return updatedCount;
};

export const syncPersonContactFields = async ({
  client,
  personId,
  notContactedAfterHours,
  now,
}: {
  client: CoreApiClient;
  personId: string;
  notContactedAfterHours: number;
  now: Date;
}): Promise<number> =>
  syncPeopleContactFields({
    client,
    filter: { id: { eq: personId } },
    notContactedAfterHours,
    now,
  });

// Only people whose fields can be wrong are scanned: leads that crossed the
// threshold, flagged people who got contacted or stopped being leads, and
// people contacted without a first response recorded.
export const syncAllPeopleContactFields = async ({
  client,
  notContactedAfterHours,
  now,
}: {
  client: CoreApiClient;
  notContactedAfterHours: number;
  now: Date;
}): Promise<number> => {
  const cutoff = new Date(
    now.getTime() - notContactedAfterHours * 3_600_000,
  ).toISOString();

  return syncPeopleContactFields({
    client,
    filter: {
      or: [
        {
          and: [
            { awaitingFirstContact: { eq: false } },
            { leadStatus: { is: 'NOT_NULL' } },
            { lastContactAt: { is: 'NULL' } },
            { createdAt: { lte: cutoff } },
          ],
        },
        {
          and: [
            { awaitingFirstContact: { eq: true } },
            {
              or: [
                { lastContactAt: { is: 'NOT_NULL' } },
                { leadStatus: { is: 'NULL' } },
              ],
            },
          ],
        },
        {
          and: [
            { firstResponseMinutes: { is: 'NULL' } },
            { lastOutboundAt: { is: 'NOT_NULL' } },
          ],
        },
      ],
    },
    notContactedAfterHours,
    now,
  });
};
