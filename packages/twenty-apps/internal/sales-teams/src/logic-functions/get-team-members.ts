import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type InputJsonSchema,
  jsonSchemaToInputSchema,
} from 'twenty-sdk/logic-function';

import { GET_TEAM_MEMBERS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  formatMemberName,
  getTeamMembersIncludingSubTeams,
} from 'src/utils/team-records';

const inputSchema: InputJsonSchema = {
  type: 'object',
  properties: {
    teamId: {
      type: 'string',
      label: 'Sales team',
      description:
        'Id of the sales team whose members, including sub-teams, to list.',
    },
  },
  required: ['teamId'],
  additionalProperties: false,
};

type GetTeamMembersResult = {
  success: boolean;
  message: string;
  teamIds: string[];
  memberIds: string[];
  members: {
    id: string;
    name: string;
    email: string;
    teamId: string;
    reportsToId: string;
  }[];
};

const failure = (message: string): GetTeamMembersResult => ({
  success: false,
  message,
  teamIds: [],
  memberIds: [],
  members: [],
});

const handler = async (input: {
  teamId?: unknown;
}): Promise<GetTeamMembersResult> => {
  const teamId = typeof input?.teamId === 'string' ? input.teamId.trim() : '';

  if (teamId === '') {
    return failure('teamId is required.');
  }

  const { teamIds, members } = await getTeamMembersIncludingSubTeams(
    new CoreApiClient(),
    teamId,
  );

  if (teamIds.length === 0) {
    return failure(`No sales team with id ${teamId}.`);
  }

  return {
    success: true,
    message: `${members.length} member(s) in ${teamIds.length} team(s).`,
    teamIds,
    memberIds: members.map((member) => member.id),
    members: members.map((member) => ({
      id: member.id,
      name: formatMemberName(member),
      // The output schema declares strings, so missing values are '' not null.
      email: member.userEmail ?? '',
      teamId: member.teamId ?? '',
      reportsToId: member.reportsToId ?? '',
    })),
  };
};

export default defineLogicFunction({
  universalIdentifier: GET_TEAM_MEMBERS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'get-team-members',
  description:
    'Lists every workspace member of a sales team, including the members of all its sub-teams.',
  timeoutSeconds: 60,
  toolTriggerSettings: { inputSchema },
  workflowActionTriggerSettings: {
    label: 'Get team members',
    icon: 'IconUsersGroup',
    inputSchema: jsonSchemaToInputSchema(inputSchema),
    outputSchema: [
      {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' },
          teamIds: { type: 'array', items: { type: 'string' } },
          memberIds: { type: 'array', items: { type: 'string' } },
          members: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                email: { type: 'string' },
                teamId: { type: 'string' },
                reportsToId: { type: 'string' },
              },
            },
          },
        },
      },
    ],
  },
  handler,
});
