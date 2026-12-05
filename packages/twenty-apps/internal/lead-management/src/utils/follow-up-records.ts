import { type CoreApiClient } from 'twenty-client-sdk/core';

import { executeWithRetry } from 'src/utils/execute-with-retry';
import { hasTimeLeft } from 'src/utils/time-budget';

// Matches the server's QUERY_MAX_RECORDS: the largest page it serves by
// default, so full scans spend as few rate-limited calls as possible.
export const QUERY_MAX_RECORDS = 200;

export type UpdateManyMutationName = 'updatePeople' | 'updateCompanies';

export type RecordUpdate = { id: string; data: Record<string, unknown> };

// isComplete is false when the run stopped at its deadline; the records it
// did not reach still hold wrong values and are fixed by the next run, which
// skips the ones already written.
export type FollowUpWriteResult = { updatedCount: number; isComplete: boolean };

export const EMPTY_WRITE_RESULT: FollowUpWriteResult = {
  updatedCount: 0,
  isComplete: true,
};

export const mergeWriteResults = (
  first: FollowUpWriteResult,
  second: FollowUpWriteResult,
): FollowUpWriteResult => ({
  updatedCount: first.updatedCount + second.updatedCount,
  isComplete: first.isComplete && second.isComplete,
});

type Connection<TNode> = {
  edges: { node: TNode }[];
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
};

// The generated client only knows this app's fields (and the Last contact
// app's) once installed, so selections and filters are passed untyped.
export const fetchAllRecords = async <TNode>({
  client,
  connectionName,
  filter,
  selection,
  deadlineAt,
}: {
  client: CoreApiClient;
  connectionName: string;
  filter: Record<string, unknown>;
  selection: Record<string, unknown>;
  deadlineAt?: number;
}): Promise<TNode[]> => {
  const nodes: TNode[] = [];
  let cursor: string | undefined;
  let hasNextPage = true;

  while (hasNextPage) {
    const response = (await executeWithRetry(
      () =>
        client.query({
          [connectionName]: {
            __args: { filter, first: QUERY_MAX_RECORDS, after: cursor },
            edges: { node: selection },
            pageInfo: { hasNextPage: true, endCursor: true },
          },
        } as Parameters<CoreApiClient['query']>[0]),
      { deadlineAt },
    )) as unknown as Record<string, Connection<TNode> | undefined>;
    const connection = response[connectionName];

    nodes.push(...(connection?.edges ?? []).map((edge) => edge.node));

    hasNextPage = connection?.pageInfo.hasNextPage ?? false;
    cursor = connection?.pageInfo.endCursor ?? undefined;
  }

  return nodes;
};

export const chunk = <TItem>(items: TItem[], size: number): TItem[][] => {
  const chunks: TItem[][] = [];

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }

  return chunks;
};

const toStableKey = (data: Record<string, unknown>): string =>
  JSON.stringify(
    Object.keys(data)
      .sort()
      .map((key) => [key, data[key]]),
  );

export const groupUpdatesByData = (
  updates: RecordUpdate[],
): { ids: string[]; data: Record<string, unknown> }[] => {
  const groups = new Map<
    string,
    { ids: string[]; data: Record<string, unknown> }
  >();

  for (const { id, data } of updates) {
    const key = toStableKey(data);
    const group = groups.get(key);

    if (group) {
      group.ids.push(id);
    } else {
      groups.set(key, { ids: [id], data });
    }
  }

  return [...groups.values()];
};

// Every API call counts against the app's rate limit, so records receiving
// identical values are written together with one update-many call.
export const writeRecordUpdates = async ({
  client,
  mutationName,
  updates,
  deadlineAt,
}: {
  client: CoreApiClient;
  mutationName: UpdateManyMutationName;
  updates: RecordUpdate[];
  deadlineAt?: number;
}): Promise<FollowUpWriteResult> => {
  let updatedCount = 0;

  for (const { ids, data } of groupUpdatesByData(updates)) {
    for (const idsChunk of chunk(ids, QUERY_MAX_RECORDS)) {
      if (!hasTimeLeft(deadlineAt)) {
        return { updatedCount, isComplete: false };
      }

      await executeWithRetry(
        () =>
          client.mutation({
            [mutationName]: {
              __args: { filter: { id: { in: idsChunk } }, data },
              id: true,
            },
          } as Parameters<CoreApiClient['mutation']>[0]),
        { deadlineAt },
      );
      updatedCount += idsChunk.length;
    }
  }

  return { updatedCount, isComplete: true };
};
