import { type CoreApiClient } from 'twenty-client-sdk/core';

import {
  resolveTeamMembers,
  type TeamNode,
} from 'src/utils/resolve-team-members';

const PAGE_SIZE = 100;

export type TeamMemberRecord = {
  id: string;
  name: { firstName: string | null; lastName: string | null } | null;
  userEmail: string | null;
  teamId: string | null;
  reportsToId: string | null;
};

type Connection<TNode> = {
  edges: { node: TNode }[];
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
} | null;

export const fetchAllTeams = async (
  client: CoreApiClient,
): Promise<TeamNode[]> => {
  const teams: TeamNode[] = [];
  let cursor: string | undefined;
  let hasNextPage = true;

  while (hasNextPage) {
    const { salesTeams } = await client.query({
      salesTeams: {
        __args: { first: PAGE_SIZE, after: cursor },
        edges: { node: { id: true, name: true, parentTeamId: true } },
        pageInfo: { hasNextPage: true, endCursor: true },
      },
    });
    const connection = salesTeams as Connection<TeamNode>;

    teams.push(...(connection?.edges ?? []).map((edge) => edge.node));
    hasNextPage = connection?.pageInfo.hasNextPage ?? false;
    cursor = connection?.pageInfo.endCursor ?? undefined;
  }

  return teams;
};

const fetchWorkspaceMembers = async (
  client: CoreApiClient,
  filter: Record<string, unknown> | undefined,
): Promise<TeamMemberRecord[]> => {
  const members: TeamMemberRecord[] = [];
  let cursor: string | undefined;
  let hasNextPage = true;

  while (hasNextPage) {
    const { workspaceMembers } = await client.query({
      workspaceMembers: {
        __args: {
          filter,
          first: PAGE_SIZE,
          after: cursor,
        },
        edges: {
          node: {
            id: true,
            name: { firstName: true, lastName: true },
            userEmail: true,
            teamId: true,
            reportsToId: true,
          },
        },
        pageInfo: { hasNextPage: true, endCursor: true },
      },
    });
    const connection = workspaceMembers as Connection<TeamMemberRecord>;

    members.push(...(connection?.edges ?? []).map((edge) => edge.node));
    hasNextPage = connection?.pageInfo.hasNextPage ?? false;
    cursor = connection?.pageInfo.endCursor ?? undefined;
  }

  return members;
};

export const fetchMembersOfTeams = (
  client: CoreApiClient,
  teamIds: string[],
): Promise<TeamMemberRecord[]> =>
  teamIds.length === 0
    ? Promise.resolve([])
    : fetchWorkspaceMembers(client, { teamId: { in: teamIds } });

export const fetchAllWorkspaceMembers = (
  client: CoreApiClient,
): Promise<TeamMemberRecord[]> => fetchWorkspaceMembers(client, undefined);

export const updateReportsTo = async (
  client: CoreApiClient,
  workspaceMemberId: string,
  reportsToId: string | null,
): Promise<void> => {
  await client.mutation({
    updateWorkspaceMember: {
      __args: { id: workspaceMemberId, data: { reportsToId } },
      id: true,
    },
  });
};

export const getTeamMembersIncludingSubTeams = async (
  client: CoreApiClient,
  teamId: string,
): Promise<{
  teams: TeamNode[];
  teamIds: string[];
  members: TeamMemberRecord[];
}> => {
  const teams = await fetchAllTeams(client);
  const { teamIds } = resolveTeamMembers(teamId, teams, []);
  const members = await fetchMembersOfTeams(client, teamIds);

  return {
    teams,
    teamIds,
    members: resolveTeamMembers(teamId, teams, members).members,
  };
};

export const formatMemberName = (member: TeamMemberRecord): string => {
  const fullName = [member.name?.firstName, member.name?.lastName]
    .filter((part) => typeof part === 'string' && part.trim() !== '')
    .join(' ');

  return fullName !== '' ? fullName : (member.userEmail ?? member.id);
};
