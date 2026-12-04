import { type CoreApiClient } from 'twenty-client-sdk/core';

import { ACTIVITY_LIST_LIMIT } from 'src/constants/activity-settings';
import {
  type ActivityRecord,
  type ActivityTargetKind,
  formatPersonName,
  TARGET_JOIN_COLUMN_BY_KIND,
} from 'src/utils/activity-record';
import { chunkIds, mergeActivities } from 'src/utils/merge-activities';

const PAGE_SIZE = 100;
// Keeps each `in` filter, and so the request URL and SQL, a bounded size for
// companies with many people.
const PERSON_ID_CHUNK_SIZE = 100;

type Connection<TNode> = {
  edges: { node: TNode }[];
  pageInfo?: { hasNextPage: boolean; endCursor: string | null };
} | null;

const nodesOf = <TNode>(connection: Connection<TNode> | undefined): TNode[] =>
  (connection?.edges ?? []).map((edge) => edge.node);

const ACTIVITY_SELECTION = {
  id: true,
  name: true,
  activityType: true,
  outcome: true,
  occurredAt: true,
  createdAt: true,
  durationMinutes: true,
  notes: true,
  owner: { id: true, name: { firstName: true, lastName: true } },
  targetPersonId: true,
  targetPerson: { id: true, name: { firstName: true, lastName: true } },
  targetCompanyId: true,
  targetOpportunityId: true,
};

const fetchActivities = async (
  client: CoreApiClient,
  filter: Record<string, unknown>,
): Promise<ActivityRecord[]> => {
  const { salesActivities } = await client.query({
    salesActivities: {
      __args: {
        filter,
        first: ACTIVITY_LIST_LIMIT,
        orderBy: [{ occurredAt: 'DescNullsLast' }],
      },
      edges: { node: ACTIVITY_SELECTION },
    },
  });

  return nodesOf(salesActivities as Connection<ActivityRecord>);
};

export const fetchCompanyPersonIds = async (
  client: CoreApiClient,
  companyId: string,
): Promise<string[]> => {
  const personIds: string[] = [];
  let cursor: string | undefined;
  let hasNextPage = true;

  while (hasNextPage) {
    const { people } = await client.query({
      people: {
        __args: {
          filter: { companyId: { eq: companyId } },
          first: PAGE_SIZE,
          after: cursor,
        },
        edges: { node: { id: true } },
        pageInfo: { hasNextPage: true, endCursor: true },
      },
    });
    const connection = people as Connection<{ id: string }>;

    personIds.push(...nodesOf(connection).map((person) => person.id));
    const endCursor = connection?.pageInfo?.endCursor ?? null;

    // Without a cursor the next request would return the first page again.
    hasNextPage =
      (connection?.pageInfo?.hasNextPage ?? false) && endCursor !== null;
    cursor = endCursor ?? undefined;
  }

  return personIds;
};

export const fetchActivitiesForRecord = async (
  client: CoreApiClient,
  kind: ActivityTargetKind,
  recordId: string,
): Promise<ActivityRecord[]> => {
  const ownFilter = { [TARGET_JOIN_COLUMN_BY_KIND[kind]]: { eq: recordId } };

  if (kind !== 'company') {
    return fetchActivities(client, ownFilter);
  }

  const personIds = await fetchCompanyPersonIds(client, recordId);
  const activityLists = await Promise.all([
    fetchActivities(client, ownFilter),
    ...chunkIds(personIds, PERSON_ID_CHUNK_SIZE).map((personIdChunk) =>
      fetchActivities(client, { targetPersonId: { in: personIdChunk } }),
    ),
  ]);

  return mergeActivities(activityLists, ACTIVITY_LIST_LIMIT);
};

export const findWorkspaceMemberIdByUserId = async (
  client: CoreApiClient,
  userId: string | null,
): Promise<string | null> => {
  if (userId === null) {
    return null;
  }

  const { workspaceMembers } = await client.query({
    workspaceMembers: {
      __args: { filter: { userId: { eq: userId } }, first: 1 },
      edges: { node: { id: true } },
    },
  });

  return nodesOf(workspaceMembers as Connection<{ id: string }>)[0]?.id ?? null;
};

// Filtered list instead of a single-record query: the latter throws on an id
// that no longer exists.
export const fetchTargetName = async (
  client: CoreApiClient,
  kind: ActivityTargetKind,
  recordId: string,
): Promise<string> => {
  if (kind === 'person') {
    const { people } = await client.query({
      people: {
        __args: { filter: { id: { eq: recordId } }, first: 1 },
        edges: {
          node: { id: true, name: { firstName: true, lastName: true } },
        },
      },
    });
    const person = nodesOf(
      people as Connection<{
        id: string;
        name: { firstName: string | null; lastName: string | null } | null;
      }>,
    )[0];

    return person ? formatPersonName(person.name) : '';
  }

  const collectionName = kind === 'company' ? 'companies' : 'opportunities';
  const result = await client.query({
    [collectionName]: {
      __args: { filter: { id: { eq: recordId } }, first: 1 },
      edges: { node: { id: true, name: true } },
    },
  });
  const record = nodesOf(
    result[collectionName] as Connection<{ id: string; name: string | null }>,
  )[0];

  return record?.name ?? '';
};

export const createSalesActivity = async (
  client: CoreApiClient,
  data: Record<string, unknown>,
): Promise<string> => {
  const { createSalesActivity: createdActivity } = await client.mutation({
    createSalesActivity: {
      __args: { data },
      id: true,
    },
  });

  return (createdActivity as { id: string }).id;
};
