export type TeamNode = {
  id: string;
  name: string | null;
  parentTeamId: string | null;
};

export type TeamMemberNode = {
  id: string;
  teamId: string | null;
};

export type TeamTreeEntry = {
  team: TeamNode;
  depth: number;
};

const byName = (left: TeamNode, right: TeamNode) =>
  (left.name ?? '').localeCompare(right.name ?? '');

// Depth-first, children sorted by name, so the result reads as an indented
// tree. Parent links are edited by hand, so a loop (A under B under A) is
// possible; each team is visited once and the loop simply ends there.
export const buildTeamTree = (
  rootTeamId: string,
  teams: TeamNode[],
): TeamTreeEntry[] => {
  const teamById = new Map(teams.map((team) => [team.id, team]));
  const childrenByParentId = new Map<string, TeamNode[]>();

  for (const team of teams) {
    if (team.parentTeamId === null || team.parentTeamId === team.id) {
      continue;
    }

    const siblings = childrenByParentId.get(team.parentTeamId) ?? [];

    siblings.push(team);
    childrenByParentId.set(team.parentTeamId, siblings);
  }

  // Archived teams are not fetched, so a team whose parent was archived has no
  // entry to hang under and becomes a root of its own: it and its sub-teams
  // stay reachable from it, not from the archived team's ancestors, rather
  // than being silently re-parented to a team nobody chose.
  const rootTeam = teamById.get(rootTeamId);

  if (rootTeam === undefined) {
    return [];
  }

  const entries: TeamTreeEntry[] = [];
  const visitedTeamIds = new Set<string>();
  const stack: TeamTreeEntry[] = [{ team: rootTeam, depth: 0 }];

  while (stack.length > 0) {
    const entry = stack.pop() as TeamTreeEntry;

    if (visitedTeamIds.has(entry.team.id)) {
      continue;
    }

    visitedTeamIds.add(entry.team.id);
    entries.push(entry);

    const children = [...(childrenByParentId.get(entry.team.id) ?? [])]
      .sort(byName)
      .reverse();

    for (const child of children) {
      if (!visitedTeamIds.has(child.id)) {
        stack.push({ team: child, depth: entry.depth + 1 });
      }
    }
  }

  return entries;
};

export const resolveTeamMembers = <TMember extends TeamMemberNode>(
  rootTeamId: string,
  teams: TeamNode[],
  members: TMember[],
): { teamIds: string[]; members: TMember[] } => {
  const teamIds = buildTeamTree(rootTeamId, teams).map(
    (entry) => entry.team.id,
  );
  const teamIdSet = new Set(teamIds);

  return {
    teamIds,
    members: members.filter(
      (member) => member.teamId !== null && teamIdSet.has(member.teamId),
    ),
  };
};
