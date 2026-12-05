import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { Response } from 'twenty-sdk/logic-function';

import {
  DIGEST_PREFERENCE_ROUTE_PATH,
  PUBLIC_ROUTE_FORWARDED_HEADERS,
} from 'src/constants/reminder-delivery';
import { SERVE_DIGEST_PREFERENCE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { appKeyValueStore } from 'src/utils/app-key-value-store';
import {
  loadMemberForPreferenceToken,
  renderPreferencePage,
  renderPreferencePageForMember,
} from 'src/utils/digest-preference';

const htmlResponse = (status: number, body: string) =>
  new Response(body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
    },
  });

const handler = async (payload: RoutePayload): Promise<object> => {
  const workspaceMemberId = payload.queryStringParameters.member ?? '';
  const token = payload.queryStringParameters.t ?? '';

  try {
    const member = await loadMemberForPreferenceToken({
      client: new CoreApiClient(),
      store: appKeyValueStore,
      workspaceMemberId,
      token,
    });

    if (!member) {
      return htmlResponse(
        404,
        renderPreferencePage({
          title: 'Link not valid',
          message:
            'This link is not valid any more. Use the link in your latest daily task digest.',
        }),
      );
    }

    return htmlResponse(200, renderPreferencePageForMember({ member, token }));
  } catch (error) {
    console.error(
      `Task reminders could not show the digest preference page: ${error instanceof Error ? error.message : String(error)}`,
    );

    return htmlResponse(
      500,
      renderPreferencePage({
        title: 'Something went wrong',
        message: 'Please try again in a minute.',
      }),
    );
  }
};

export default defineLogicFunction({
  universalIdentifier:
    SERVE_DIGEST_PREFERENCE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'serve-digest-preference',
  description:
    'Shows the page linked from the daily task digest where a rep turns the digest off or back on.',
  timeoutSeconds: 30,
  handler,
  httpRouteTriggerSettings: {
    path: DIGEST_PREFERENCE_ROUTE_PATH,
    httpMethod: 'GET',
    isAuthRequired: false,
    forwardedRequestHeaders: PUBLIC_ROUTE_FORWARDED_HEADERS,
  },
});
