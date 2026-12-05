import { type CoreApiClient } from 'twenty-client-sdk/core';

import {
  computeAwaitingFirstContact,
  computeFirstResponseMinutes,
} from 'src/utils/compute-follow-up-rollup';
import {
  fetchAllRecords,
  type FollowUpWriteResult,
  type RecordUpdate,
  writeRecordUpdates,
} from 'src/utils/follow-up-records';

// lastContactAt belongs to the Last contact app.
type PersonContactNode = {
  id: string;
  createdAt: string | null;
  leadStatus: string | null;
  lastContactAt: string | null;
  firstResponseMinutes: number | null;
  awaitingFirstContact: boolean | null;
};

const PERSON_CONTACT_SELECTION = {
  id: true,
  createdAt: true,
  leadStatus: true,
  lastContactAt: true,
  firstResponseMinutes: true,
  awaitingFirstContact: true,
};

type LastOutboundSnapshot = { lastOutboundAt?: string | null } | null;

// Last outbound holds the latest outbound contact, so it only tells the
// first response when an update moves it from empty to a value.
export const getFirstOutboundAt = ({
  before,
  after,
}: {
  before: LastOutboundSnapshot | undefined;
  after: LastOutboundSnapshot | undefined;
}): string | null =>
  before && !before.lastOutboundAt && after?.lastOutboundAt
    ? after.lastOutboundAt
    : null;

export const computePersonContactUpdate = ({
  person,
  firstOutboundAt = null,
  notContactedAfterHours,
  now,
}: {
  person: PersonContactNode;
  firstOutboundAt?: string | null;
  notContactedAfterHours: number;
  now: Date;
}): Record<string, unknown> | null => {
  const data: Record<string, unknown> = {};

  if (person.firstResponseMinutes === null) {
    const firstResponseMinutes = computeFirstResponseMinutes({
      createdAt: person.createdAt,
      firstOutboundAt,
    });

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
  firstOutboundAt,
  notContactedAfterHours,
  now,
  deadlineAt,
}: {
  client: CoreApiClient;
  filter: Record<string, unknown>;
  firstOutboundAt?: string | null;
  notContactedAfterHours: number;
  now: Date;
  deadlineAt?: number;
}): Promise<FollowUpWriteResult> => {
  // Collected before writing: updated people drop out of the filter, which
  // would shift the pages under a cursor.
  const people = await fetchAllRecords<PersonContactNode>({
    client,
    deadlineAt,
    connectionName: 'people',
    filter,
    selection: PERSON_CONTACT_SELECTION,
  });
  const updates: RecordUpdate[] = [];

  for (const person of people) {
    const data = computePersonContactUpdate({
      person,
      firstOutboundAt,
      notContactedAfterHours,
      now,
    });

    if (data) {
      updates.push({ id: person.id, data });
    }
  }

  return writeRecordUpdates({
    client,
    mutationName: 'updatePeople',
    updates,
    deadlineAt,
  });
};

export const syncPersonContactFields = async ({
  client,
  personId,
  firstOutboundAt,
  notContactedAfterHours,
  now,
  deadlineAt,
}: {
  client: CoreApiClient;
  personId: string;
  firstOutboundAt: string | null;
  notContactedAfterHours: number;
  now: Date;
  deadlineAt?: number;
}): Promise<FollowUpWriteResult> =>
  syncPeopleContactFields({
    client,
    filter: { id: { eq: personId } },
    firstOutboundAt,
    notContactedAfterHours,
    now,
    deadlineAt,
  });

export const buildContactFieldsScanFilter = ({
  notContactedAfterHours,
  now,
}: {
  notContactedAfterHours: number;
  now: Date;
}): Record<string, unknown> => {
  const cutoff = new Date(
    now.getTime() - notContactedAfterHours * 3_600_000,
  ).toISOString();

  return {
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
              // Still inside the window after NOT_CONTACTED_AFTER_HOURS
              // was raised.
              { createdAt: { gt: cutoff } },
            ],
          },
        ],
      },
    ],
  };
};

// Only people whose Not contacted flag can be wrong are scanned: leads that
// crossed the threshold, and flagged people who got contacted, stopped being
// leads or are back inside a raised threshold. First response is never
// backfilled here: Last outbound already moved past the first contact.
export const syncAllPeopleContactFields = async ({
  client,
  notContactedAfterHours,
  now,
  deadlineAt,
}: {
  client: CoreApiClient;
  notContactedAfterHours: number;
  now: Date;
  deadlineAt?: number;
}): Promise<FollowUpWriteResult> =>
  syncPeopleContactFields({
    client,
    filter: buildContactFieldsScanFilter({ notContactedAfterHours, now }),
    notContactedAfterHours,
    now,
    deadlineAt,
  });
