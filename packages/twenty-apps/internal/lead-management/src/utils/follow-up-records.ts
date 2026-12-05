import { type CoreApiClient } from 'twenty-client-sdk/core';

import { executeWithRetry } from 'src/utils/execute-with-retry';

export const QUERY_MAX_RECORDS = 100;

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
}: {
  client: CoreApiClient;
  connectionName: string;
  filter: Record<string, unknown>;
  selection: Record<string, unknown>;
}): Promise<TNode[]> => {
  const nodes: TNode[] = [];
  let cursor: string | undefined;
  let hasNextPage = true;

  while (hasNextPage) {
    const response = (await executeWithRetry(() =>
      client.query({
        [connectionName]: {
          __args: { filter, first: QUERY_MAX_RECORDS, after: cursor },
          edges: { node: selection },
          pageInfo: { hasNextPage: true, endCursor: true },
        },
      } as Parameters<CoreApiClient['query']>[0]),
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

export const updateRecord = async ({
  client,
  mutationName,
  id,
  data,
}: {
  client: CoreApiClient;
  mutationName: 'updatePerson' | 'updateCompany';
  id: string;
  data: Record<string, unknown>;
}): Promise<void> => {
  await executeWithRetry(() =>
    client.mutation({
      [mutationName]: { __args: { id, data }, id: true },
    } as Parameters<CoreApiClient['mutation']>[0]),
  );
};
