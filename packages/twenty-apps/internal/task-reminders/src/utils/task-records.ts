import { type CoreApiClient } from 'twenty-client-sdk/core';

import { TASK_STATUS_DONE } from 'src/constants/task-type';
import { executeWithRetry } from 'src/utils/execute-with-retry';
import { hasTimeLeft } from 'src/utils/time-budget';

// Matches the server's QUERY_MAX_RECORDS: the largest page it serves, so
// scans spend as few rate-limited calls as possible.
export const QUERY_MAX_RECORDS = 200;

export type FullName = { firstName?: string | null; lastName?: string | null };

export type TaskTargetNode = {
  targetPerson?: { id: string; name?: FullName | null } | null;
  targetCompany?: { id: string; name?: string | null } | null;
  targetOpportunity?: { id: string; name?: string | null } | null;
};

export type ReminderTaskNode = {
  id: string;
  title: string | null;
  dueAt: string | null;
  status: string | null;
  taskType?: string | null;
  reminderMinutesBefore?: number | null;
  reminderSentAt?: string | null;
  assigneeId: string | null;
  taskTargets?: { edges: { node: TaskTargetNode }[] } | null;
};

export type WorkspaceMemberNode = {
  id: string;
  name?: FullName | null;
  userEmail: string | null;
  timeZone?: string | null;
  locale?: string | null;
  taskDigestOptOut?: boolean | null;
};

export const TASK_TARGET_SELECTION = {
  edges: {
    node: {
      targetPerson: { id: true, name: { firstName: true, lastName: true } },
      targetCompany: { id: true, name: true },
      targetOpportunity: { id: true, name: true },
    },
  },
};

export const WORKSPACE_MEMBER_SELECTION = {
  id: true,
  name: { firstName: true, lastName: true },
  userEmail: true,
  timeZone: true,
  locale: true,
  taskDigestOptOut: true,
};

export const OPEN_TASK_FILTER = {
  or: [{ status: { neq: TASK_STATUS_DONE } }, { status: { is: 'NULL' } }],
};

type Connection<TNode> = {
  edges: { node: TNode }[];
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
};

export type FetchResult<TNode> = { nodes: TNode[]; isComplete: boolean };

// The generated client only knows this app's fields once installed, so
// selections and filters are passed untyped.
export const fetchAllRecords = async <TNode>({
  client,
  connectionName,
  filter,
  selection,
  orderBy,
  deadlineAt,
}: {
  client: CoreApiClient;
  connectionName: string;
  filter: Record<string, unknown>;
  selection: Record<string, unknown>;
  orderBy?: Record<string, string>[];
  deadlineAt?: number;
}): Promise<FetchResult<TNode>> => {
  const nodes: TNode[] = [];
  let cursor: string | undefined;
  let hasNextPage = true;

  while (hasNextPage) {
    if (!hasTimeLeft(deadlineAt)) {
      return { nodes, isComplete: false };
    }

    const response = (await executeWithRetry(
      () =>
        client.query({
          [connectionName]: {
            __args: {
              filter,
              first: QUERY_MAX_RECORDS,
              after: cursor,
              ...(orderBy ? { orderBy } : {}),
            },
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

  return { nodes, isComplete: true };
};

export const chunk = <TItem>(items: TItem[], size: number): TItem[][] => {
  const chunks: TItem[][] = [];

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }

  return chunks;
};

export const formatFullName = (name: FullName | null | undefined): string =>
  [name?.firstName ?? '', name?.lastName ?? '']
    .map((part) => part.trim())
    .filter((part) => part !== '')
    .join(' ');

export const describeTaskTargets = (
  taskTargets: ReminderTaskNode['taskTargets'],
): string[] =>
  (taskTargets?.edges ?? [])
    .map(({ node }) => {
      if (node.targetPerson) {
        return formatFullName(node.targetPerson.name) || 'Unnamed person';
      }

      if (node.targetCompany) {
        return (node.targetCompany.name ?? '').trim() || 'Unnamed company';
      }

      if (node.targetOpportunity) {
        return (node.targetOpportunity.name ?? '').trim() || 'Unnamed deal';
      }

      return '';
    })
    .filter((label) => label !== '');
