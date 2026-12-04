import { defineLogicFunction } from 'twenty-sdk/define';
import { Response } from 'twenty-sdk/logic-function';

import { ACTIVITY_TYPES_ROUTE_PATH } from 'src/constants/activity-settings';
import { LIST_ACTIVITY_TYPES_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { fetchActivitySelectOptions } from 'src/utils/fetch-activity-select-options';

const handler = async () => {
  try {
    return await fetchActivitySelectOptions();
  } catch (error) {
    console.error(
      `Sales activities could not read the activity types: ${error instanceof Error ? error.message : String(error)}`,
    );

    return new Response(
      { message: 'Could not read the activity types. Try again in a minute.' },
      { status: 500 },
    );
  }
};

export default defineLogicFunction({
  universalIdentifier: LIST_ACTIVITY_TYPES_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'list-activity-types',
  description:
    'Lists the activity types and outcomes admins have set up, in display order, for integrations, workflows and agents.',
  timeoutSeconds: 30,
  handler,
  httpRouteTriggerSettings: {
    path: ACTIVITY_TYPES_ROUTE_PATH,
    httpMethod: 'GET',
    isAuthRequired: true,
  },
});
