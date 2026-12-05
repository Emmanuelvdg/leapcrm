import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { Response } from 'twenty-sdk/logic-function';

import {
  UPDATE_DIGEST_PREFERENCE_ROUTE_PATH,
  PUBLIC_ROUTE_FORWARDED_HEADERS,
} from 'src/constants/reminder-delivery';
import { UPDATE_DIGEST_PREFERENCE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { appKeyValueStore } from 'src/utils/app-key-value-store';
import {
  loadMemberForPreferenceToken,
  parseDigestPreferenceRequest,
  updateTaskDigestOptOut,
} from 'src/utils/digest-preference';

const jsonResponse = (status: number, body: object) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });

// Members cannot edit their own workspace member record, so the signed link
// from the digest is how they change this setting; the app role writes it.
const handler = async (payload: RoutePayload): Promise<object> => {
  const request = parseDigestPreferenceRequest(payload.body);

  if (!request) {
    return jsonResponse(400, { ok: false, message: 'Invalid request.' });
  }

  try {
    const client = new CoreApiClient();
    const member = await loadMemberForPreferenceToken({
      client,
      store: appKeyValueStore,
      workspaceMemberId: request.workspaceMemberId,
      token: request.token,
    });

    if (!member) {
      return jsonResponse(404, {
        ok: false,
        message: 'This link is not valid any more.',
      });
    }

    if ((member.taskDigestOptOut === true) !== request.taskDigestOptOut) {
      await updateTaskDigestOptOut({
        client,
        workspaceMemberId: member.id,
        taskDigestOptOut: request.taskDigestOptOut,
      });
    }

    return jsonResponse(200, {
      ok: true,
      taskDigestOptOut: request.taskDigestOptOut,
    });
  } catch (error) {
    console.error(
      `Task reminders could not update the digest preference of workspace member ${request.workspaceMemberId}: ${error instanceof Error ? error.message : String(error)}`,
    );

    return jsonResponse(500, {
      ok: false,
      message: 'Something went wrong. Please try again in a minute.',
    });
  }
};

export default defineLogicFunction({
  universalIdentifier:
    UPDATE_DIGEST_PREFERENCE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'update-digest-preference',
  description:
    'Turns the daily task digest off or back on for the rep whose signed link was used.',
  timeoutSeconds: 30,
  handler,
  httpRouteTriggerSettings: {
    path: UPDATE_DIGEST_PREFERENCE_ROUTE_PATH,
    httpMethod: 'POST',
    isAuthRequired: false,
    forwardedRequestHeaders: PUBLIC_ROUTE_FORWARDED_HEADERS,
  },
});
