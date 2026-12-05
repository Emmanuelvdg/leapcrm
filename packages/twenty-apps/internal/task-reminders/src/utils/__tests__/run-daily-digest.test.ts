import { type CoreApiClient } from 'twenty-client-sdk/core';
import { describe, expect, it, vi } from 'vitest';

import { DIGEST_SENT_DATES_KEY } from 'src/constants/reminder-delivery';
import { type KeyValueStore } from 'src/utils/digest-preference-token';
import { type SendEmail } from 'src/utils/email-sender';
import { runDailyDigest } from 'src/utils/run-daily-digest';
import {
  type ReminderTaskNode,
  type WorkspaceMemberNode,
} from 'src/utils/task-records';

// 08:00 in Kolkata.
const NOW = new Date('2026-12-05T02:30:00.000Z');

const MEMBERS: WorkspaceMemberNode[] = [
  {
    id: 'asha',
    name: { firstName: 'Asha' },
    userEmail: 'asha@example.com',
    timeZone: 'Asia/Kolkata',
  },
  {
    id: 'ravi',
    userEmail: 'ravi@example.com',
    timeZone: 'Asia/Kolkata',
  },
  {
    id: 'opted-out',
    userEmail: 'out@example.com',
    timeZone: 'Asia/Kolkata',
    taskDigestOptOut: true,
  },
];

const TASKS: ReminderTaskNode[] = [
  {
    id: 'task-1',
    title: 'Call Mehta',
    dueAt: '2026-12-05T06:00:00.000Z',
    status: 'TODO',
    assigneeId: 'asha',
  },
  {
    id: 'task-2',
    title: 'Send brochure',
    dueAt: '2026-12-03T06:00:00.000Z',
    status: 'IN_PROGRESS',
    assigneeId: 'asha',
  },
];

const connection = <TNode>(nodes: TNode[]) => ({
  edges: nodes.map((node) => ({ node })),
  pageInfo: { hasNextPage: false, endCursor: null },
});

const createStore = (initial: Record<string, unknown> = {}) => {
  const values = new Map<string, unknown>(Object.entries(initial));

  const store: KeyValueStore = {
    get: async <TValue>(key: string) =>
      (values.get(key) ?? null) as TValue | null,
    set: async (key, value) => {
      values.set(key, value);
    },
  };

  return { store, values };
};

const createClient = () => {
  const query = vi.fn(async (request: Record<string, unknown>) =>
    'tasks' in request
      ? { tasks: connection(TASKS) }
      : { workspaceMembers: connection(MEMBERS) },
  );

  return { client: { query } as unknown as CoreApiClient, query };
};

const run = ({
  store,
  sendEmail,
  client = createClient().client,
}: {
  store: KeyValueStore;
  sendEmail: SendEmail;
  client?: CoreApiClient;
}) =>
  runDailyDigest({
    client,
    store,
    getSendEmail: async () => sendEmail,
    baseUrl: 'https://acme.clicksy.ai',
    digestHour: 8,
    defaultTimeZone: 'UTC',
    now: NOW,
  });

describe('runDailyDigest', () => {
  it('emails each rep with tasks one digest and records the local date for everyone due', async () => {
    const { store, values } = createStore();
    const sendEmail = vi.fn<SendEmail>(async () => {});

    const result = await run({ store, sendEmail });

    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendEmail.mock.calls[0][0].to).toBe('asha@example.com');
    expect(sendEmail.mock.calls[0][0].content.subject).toBe(
      'Your tasks today: 1 due today, 1 overdue',
    );
    expect(sendEmail.mock.calls[0][0].content.text).toContain(
      'https://acme.clicksy.ai/s/task-reminders/digest-preference?member=asha&t=',
    );
    expect(values.get(DIGEST_SENT_DATES_KEY)).toEqual({
      asha: '2026-12-05',
      ravi: '2026-12-05',
    });
    expect(result).toMatchObject({ dueCount: 2, sentCount: 1, emptyCount: 1 });
  });

  it('does not send again on a later run the same day', async () => {
    const { store } = createStore({
      [DIGEST_SENT_DATES_KEY]: { asha: '2026-12-05', ravi: '2026-12-05' },
    });
    const sendEmail = vi.fn<SendEmail>(async () => {});
    const { client, query } = createClient();

    await run({ store, sendEmail, client });

    expect(sendEmail).not.toHaveBeenCalled();
    expect(query).toHaveBeenCalledTimes(1);
  });

  it('leaves a failed digest unrecorded so the next hourly run retries', async () => {
    const { store, values } = createStore();
    const sendEmail = vi.fn<SendEmail>(async () => {
      throw new Error('Sending is suspended');
    });

    const result = await run({ store, sendEmail });

    expect(result.failedCount).toBe(1);
    expect(values.get(DIGEST_SENT_DATES_KEY)).toEqual({ ravi: '2026-12-05' });
  });

  it('records each digest as soon as it is sent, so a run stopped midway does not resend it', async () => {
    const { store, values } = createStore();
    const query = vi.fn(async (request: Record<string, unknown>) =>
      'tasks' in request
        ? {
            tasks: connection([
              ...TASKS,
              { ...TASKS[0], id: 'task-3', assigneeId: 'ravi' },
            ]),
          }
        : { workspaceMembers: connection(MEMBERS) },
    );
    const recordedBeforeSecondSend: unknown[] = [];
    const sendEmail = vi.fn<SendEmail>(async () => {
      if (sendEmail.mock.calls.length === 2) {
        recordedBeforeSecondSend.push(values.get(DIGEST_SENT_DATES_KEY));
        throw new Error('Function timed out');
      }
    });

    await run({
      store,
      sendEmail,
      client: { query } as unknown as CoreApiClient,
    });

    expect(recordedBeforeSecondSend).toEqual([{ asha: '2026-12-05' }]);
    expect(values.get(DIGEST_SENT_DATES_KEY)).toEqual({ asha: '2026-12-05' });
  });

  it('retries the key-value store when it is rate limited', async () => {
    vi.useFakeTimers();

    try {
      const { store, values } = createStore();
      const set = vi
        .fn(store.set)
        .mockRejectedValueOnce(new Error('Too Many Requests: '));
      const sendEmail = vi.fn<SendEmail>(async () => {});

      const promise = run({ store: { get: store.get, set }, sendEmail });

      await vi.advanceTimersByTimeAsync(5_000);
      await promise;

      expect(values.get(DIGEST_SENT_DATES_KEY)).toEqual({
        asha: '2026-12-05',
        ravi: '2026-12-05',
      });
    } finally {
      vi.useRealTimers();
    }
  });
});
