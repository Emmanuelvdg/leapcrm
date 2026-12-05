import { type CoreApiClient } from 'twenty-client-sdk/core';

import { UPDATE_DIGEST_PREFERENCE_ROUTE_PATH } from 'src/constants/reminder-delivery';
import { escapeHtml } from 'src/utils/build-task-emails';
import {
  getDigestPreferenceSecret,
  type KeyValueStore,
  verifyDigestPreferenceToken,
} from 'src/utils/digest-preference-token';
import {
  formatFullName,
  WORKSPACE_MEMBER_SELECTION,
  type WorkspaceMemberNode,
} from 'src/utils/task-records';

export const loadMemberForPreferenceToken = async ({
  client,
  store,
  workspaceMemberId,
  token,
}: {
  client: CoreApiClient;
  store: KeyValueStore;
  workspaceMemberId: string;
  token: string;
}): Promise<WorkspaceMemberNode | null> => {
  const secret = await getDigestPreferenceSecret({
    store,
    shouldCreate: false,
  });

  if (
    !secret ||
    !(await verifyDigestPreferenceToken({ secret, workspaceMemberId, token }))
  ) {
    return null;
  }

  const response = (await client.query({
    workspaceMembers: {
      __args: { filter: { id: { eq: workspaceMemberId } }, first: 1 },
      edges: { node: WORKSPACE_MEMBER_SELECTION },
    },
  } as Parameters<CoreApiClient['query']>[0])) as {
    workspaceMembers?: { edges: { node: WorkspaceMemberNode }[] };
  };

  return response.workspaceMembers?.edges[0]?.node ?? null;
};

export const updateTaskDigestOptOut = async ({
  client,
  workspaceMemberId,
  taskDigestOptOut,
}: {
  client: CoreApiClient;
  workspaceMemberId: string;
  taskDigestOptOut: boolean;
}): Promise<void> => {
  // The generated client only knows taskDigestOptOut once installed.
  const data: Record<string, unknown> = { taskDigestOptOut };

  await client.mutation({
    updateWorkspaceMember: {
      __args: { id: workspaceMemberId, data },
      id: true,
    },
  } as Parameters<CoreApiClient['mutation']>[0]);
};

export const parseDigestPreferenceRequest = (
  body: unknown,
): {
  workspaceMemberId: string;
  token: string;
  taskDigestOptOut: boolean;
} | null => {
  const record = (body ?? {}) as Record<string, unknown>;

  if (
    typeof record.member !== 'string' ||
    typeof record.t !== 'string' ||
    typeof record.optOut !== 'boolean'
  ) {
    return null;
  }

  return {
    workspaceMemberId: record.member,
    token: record.t,
    taskDigestOptOut: record.optOut,
  };
};

const PAGE_STYLE =
  'body{margin:0;padding:32px 16px;background:#f5f7fb;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2937}' +
  'main{max-width:480px;margin:0 auto;background:#fff;border-radius:8px;padding:24px}' +
  'h1{font-size:20px;margin:0 0 12px}p{line-height:1.5}' +
  'button{background:#2563EB;color:#fff;border:0;border-radius:6px;padding:10px 16px;font-size:15px;font-weight:600;cursor:pointer}' +
  'button[disabled]{opacity:.6;cursor:default}';

// Changing the setting needs a click: mail scanners open links in emails,
// and a GET that unsubscribed would turn digests off for people who never
// asked.
const PAGE_SCRIPT = `
const config = JSON.parse(document.getElementById('preference-config').textContent);
const button = document.getElementById('toggle');
const status = document.getElementById('status');
button.addEventListener('click', () => {
  button.disabled = true;
  fetch(config.url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ member: config.member, t: config.token, optOut: config.nextOptOut }) })
    .then((response) => response.json().then((body) => ({ ok: response.ok, body })))
    .then(({ ok, body }) => {
      if (!ok) { throw new Error(body.message || 'Request failed'); }
      status.textContent = body.taskDigestOptOut ? 'Done. You will no longer get the daily task digest.' : 'Done. You will get the daily task digest again.';
      button.remove();
    })
    .catch(() => { status.textContent = 'Something went wrong. Please try again in a minute.'; button.disabled = false; });
});
`;

const toInlineScriptJson = (value: unknown): string =>
  JSON.stringify(value).replace(/</g, '\\u003c');

export const renderPreferencePage = ({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: {
    label: string;
    workspaceMemberId: string;
    token: string;
    nextOptOut: boolean;
  };
}): string =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
  `<title>${escapeHtml(title)}</title><style>${PAGE_STYLE}</style></head><body><main>` +
  `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p>` +
  (action
    ? `<button id="toggle" type="button">${escapeHtml(action.label)}</button><p id="status" role="status"></p>` +
      `<script type="application/json" id="preference-config">${toInlineScriptJson(
        {
          url: `/s${UPDATE_DIGEST_PREFERENCE_ROUTE_PATH}`,
          member: action.workspaceMemberId,
          token: action.token,
          nextOptOut: action.nextOptOut,
        },
      )}</script><script>${PAGE_SCRIPT}</script>`
    : '') +
  `</main></body></html>`;

export const renderPreferencePageForMember = ({
  member,
  token,
}: {
  member: WorkspaceMemberNode;
  token: string;
}): string => {
  const isOptedOut = member.taskDigestOptOut === true;
  const name = formatFullName(member.name);
  const who = name ? `${name}, you` : 'You';

  return renderPreferencePage({
    title: 'Daily task digest',
    message: isOptedOut
      ? `${who} do not get the daily email of your tasks due today and overdue.`
      : `${who} get a daily email of your tasks due today and overdue. Task reminders are not affected.`,
    action: {
      label: isOptedOut ? 'Send me the daily digest' : 'Stop the daily digest',
      workspaceMemberId: member.id,
      token,
      nextOptOut: !isOptedOut,
    },
  });
};
