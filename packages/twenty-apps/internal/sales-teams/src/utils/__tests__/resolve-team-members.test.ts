import { describe, expect, it } from 'vitest';

import {
  buildTeamTree,
  resolveTeamMembers,
  type TeamNode,
} from 'src/utils/resolve-team-members';

const team = (
  id: string,
  parentTeamId: string | null,
  name: string = id,
): TeamNode => ({ id, name, parentTeamId });

const member = (id: string, teamId: string | null) => ({ id, teamId });

// india
// ├── north
// │   └── delhi
// └── south
// emea
const TEAMS = [
  team('emea', null),
  team('south', 'india'),
  team('delhi', 'north'),
  team('india', null),
  team('north', 'india'),
];

const MEMBERS = [
  member('asha', 'india'),
  member('ravi', 'north'),
  member('meera', 'delhi'),
  member('kiran', 'south'),
  member('lars', 'emea'),
  member('nobody', null),
];

describe('buildTeamTree', () => {
  it('lists a team and its sub-teams depth first, children by name', () => {
    expect(
      buildTeamTree('india', TEAMS).map((entry) => [
        entry.team.id,
        entry.depth,
      ]),
    ).toEqual([
      ['india', 0],
      ['north', 1],
      ['delhi', 2],
      ['south', 1],
    ]);
  });

  it('returns nothing for an unknown team', () => {
    expect(buildTeamTree('missing', TEAMS)).toEqual([]);
  });
});

describe('resolveTeamMembers', () => {
  it('includes the members of every sub-team', () => {
    const result = resolveTeamMembers('india', TEAMS, MEMBERS);

    expect(result.teamIds).toEqual(['india', 'north', 'delhi', 'south']);
    expect(result.members.map(({ id }) => id)).toEqual([
      'asha',
      'ravi',
      'meera',
      'kiran',
    ]);
  });

  it('only returns members below a sub-team, not its parents or siblings', () => {
    expect(
      resolveTeamMembers('north', TEAMS, MEMBERS).members.map(({ id }) => id),
    ).toEqual(['ravi', 'meera']);
  });

  it('returns a leaf team with only its own members', () => {
    const result = resolveTeamMembers('delhi', TEAMS, MEMBERS);

    expect(result.teamIds).toEqual(['delhi']);
    expect(result.members.map(({ id }) => id)).toEqual(['meera']);
  });

  it('stops at a loop in the parent links instead of running forever', () => {
    const loopingTeams = [
      team('a', 'c'),
      team('b', 'a'),
      team('c', 'b'),
      team('d', 'c'),
    ];
    const members = [
      member('m1', 'a'),
      member('m2', 'b'),
      member('m3', 'c'),
      member('m4', 'd'),
    ];

    const result = resolveTeamMembers('a', loopingTeams, members);

    expect(result.teamIds).toEqual(['a', 'b', 'c', 'd']);
    expect(result.members.map(({ id }) => id)).toEqual([
      'm1',
      'm2',
      'm3',
      'm4',
    ]);
  });

  it('ignores a team that is its own parent', () => {
    const result = resolveTeamMembers(
      'solo',
      [team('solo', 'solo')],
      [member('m1', 'solo')],
    );

    expect(result.teamIds).toEqual(['solo']);
    expect(result.members.map(({ id }) => id)).toEqual(['m1']);
  });

  it('treats a team whose parent was archived as a root of its own', () => {
    // north was archived, so it is not in the fetched teams
    const teamsWithoutNorth = TEAMS.filter(({ id }) => id !== 'north');

    expect(
      resolveTeamMembers('india', teamsWithoutNorth, MEMBERS).members.map(
        ({ id }) => id,
      ),
    ).toEqual(['asha', 'kiran']);
    expect(resolveTeamMembers('delhi', teamsWithoutNorth, MEMBERS)).toEqual({
      teamIds: ['delhi'],
      members: [member('meera', 'delhi')],
    });
  });

  it('returns no members for an unknown team', () => {
    expect(resolveTeamMembers('missing', TEAMS, MEMBERS)).toEqual({
      teamIds: [],
      members: [],
    });
  });
});
