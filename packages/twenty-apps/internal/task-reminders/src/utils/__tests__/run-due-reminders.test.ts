import { type CoreApiClient } from 'twenty-client-sdk/core';
import { describe, expect, it, vi } from 'vitest';

import { type SendEmail } from 'src/utils/email-sender';
import { runDueReminders } from 'src/utils/run-due-reminders';
import {
  type ReminderTaskNode,
  type WorkspaceMemberNode,
} from 'src/utils/task-records';

const NOW = new Date('2026-12-05T10:00:00.000Z');

const dueTask = (id: string, assigneeId = 'member-1'): ReminderTaskNode => ({
  id,
  title: `Task ${id}`,
  dueAt: '2026-12-05T10:10:00.000Z',
  status: 'TODO',
  reminderMinutesBefore: 15,
  reminderSentAt: null,
  assigneeId,
});

const MEMBERS: WorkspaceMemberNode[] = [
  {
    id: 'member-1',
    name: { firstName: 'Asha', lastName: 'Rao' },
    userEmail: 'asha@example.com',
    timeZone: 'Asia/Kolkata',
    locale: 'en',
  },
  { id: 'member-2', userEmail: '', timeZone: 'UTC' },
  {
    id: 'member-3',
    name: { firstName: 'Ravi' },
    userEmail: 'ravi@example.com',
    timeZone: 'UTC',
  },
];

const TARGETS = {
  edges: [
    {
      node: { targetCompany: { id: 'company-1', name: 'Mehta Builders' } },
    },
  ],
};

const connection = <TNode>(nodes: TNode[]) => ({
  edges: nodes.map((node) => ({ node })),
  pageInfo: { hasNextPage: false, endCursor: null },
});

type QueryRequest = {
  tasks?: { __args: { filter: { id?: { in: string[] } } } };
  workspaceMembers?: { __args: { filter: { id: { in: string[] } } } };
};

type UpdateTasksRequest = {
  updateTasks: {
    __args: {
      filter: { id: { in: string[] }; reminderSentAt: unknown };
      data: { reminderSentAt: string | null };
    };
  };
};

// tasks is what the scan reads; tasksAtClaim is the task as it is when the
// claim writes it, for edits made between the two.
const createClient = ({
  tasks,
  tasksAtClaim = tasks,
  claimedIds,
}: {
  tasks: ReminderTaskNode[];
  tasksAtClaim?: ReminderTaskNode[];
  claimedIds?: string[];
}) => {
  const query = vi.fn(async (request: QueryRequest) => {
    if (request.workspaceMembers) {
      const ids = request.workspaceMembers.__args.filter.id.in;

      return {
        workspaceMembers: connection(
          MEMBERS.filter((member) => ids.includes(member.id)),
        ),
      };
    }

    const targetIds = request.tasks?.__args.filter.id?.in;

    return {
      tasks: targetIds
        ? connection(targetIds.map((id) => ({ id, taskTargets: TARGETS })))
        : connection(tasks),
    };
  });
  const mutation = vi.fn(async (request: UpdateTasksRequest) => {
    const { filter, data } = request.updateTasks.__args;
    const isClaim = data.reminderSentAt !== null;
    const matchedIds =
      isClaim && claimedIds
        ? filter.id.in.filter((id) => claimedIds.includes(id))
        : filter.id.in;

    return {
      updateTasks: matchedIds.map((id) => ({
        ...(tasksAtClaim.find((task) => task.id === id) ?? { id }),
        reminderSentAt: data.reminderSentAt,
      })),
    };
  });

  return {
    client: { query, mutation } as unknown as CoreApiClient,
    query,
    mutation,
  };
};

const createSendEmail = (implementation?: () => Promise<void>) =>
  vi.fn<SendEmail>(implementation ?? (async () => {}));

const run = (client: CoreApiClient, sendEmail: SendEmail) =>
  runDueReminders({
    client,
    getSendEmail: async () => sendEmail,
    getBaseUrl: async () => 'https://acme.clicksy.ai',
    defaultTimeZone: 'UTC',
    now: NOW,
  });

const releaseCalls = (mutation: ReturnType<typeof createClient>['mutation']) =>
  mutation.mock.calls
    .map(([request]) => request.updateTasks.__args)
    .filter((args) => args.data.reminderSentAt === null);

describe('runDueReminders', () => {
  it('sends one email per due task to the assignee, marking them sent first', async () => {
    const { client, mutation } = createClient({
      tasks: [dueTask('task-1'), dueTask('task-2')],
    });
    const sendEmail = createSendEmail();

    const result = await run(client, sendEmail);

    expect(sendEmail.mock.calls.map(([input]) => input.to)).toEqual([
      'asha@example.com',
      'asha@example.com',
    ]);
    expect(mutation).toHaveBeenCalledTimes(1);
    expect(mutation.mock.calls[0][0].updateTasks.__args.filter).toEqual({
      id: { in: ['task-1', 'task-2'] },
      reminderSentAt: { is: 'NULL' },
    });
    expect(result).toMatchObject({ dueCount: 2, sentCount: 2, failedCount: 0 });
  });

  it('reads linked records only for the tasks it reminds', async () => {
    const { client, query } = createClient({
      tasks: [
        dueTask('task-1'),
        { ...dueTask('task-2'), dueAt: '2026-12-06T10:00:00.000Z' },
      ],
    });
    const sendEmail = createSendEmail();

    await run(client, sendEmail);

    const targetQueries = query.mock.calls.filter(
      ([request]) => request.tasks?.__args.filter.id?.in,
    );

    expect(targetQueries).toHaveLength(1);
    expect(targetQueries[0][0].tasks?.__args.filter.id?.in).toEqual(['task-1']);
    expect(sendEmail.mock.calls[0][0].content.text).toContain(
      'Linked to: Mehta Builders',
    );
  });

  it('does not set up the sender when nothing is due', async () => {
    const { client } = createClient({
      tasks: [{ ...dueTask('task-1'), dueAt: '2026-12-06T10:00:00.000Z' }],
    });
    const getSendEmail = vi.fn(async () => createSendEmail());
    const getBaseUrl = vi.fn(async () => null);

    await runDueReminders({
      client,
      getSendEmail,
      getBaseUrl,
      defaultTimeZone: 'UTC',
      now: NOW,
    });

    expect(getSendEmail).not.toHaveBeenCalled();
    expect(getBaseUrl).not.toHaveBeenCalled();
  });

  it('does not send a reminder another run already claimed', async () => {
    const { client } = createClient({
      tasks: [dueTask('task-1'), dueTask('task-2')],
      claimedIds: ['task-2'],
    });
    const sendEmail = createSendEmail();

    await run(client, sendEmail);

    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendEmail.mock.calls[0][0].content.subject).toContain('Task task-2');
  });

  it('does not remind about a task completed after it was read, and hands it back', async () => {
    const { client, mutation } = createClient({
      tasks: [dueTask('task-1')],
      tasksAtClaim: [{ ...dueTask('task-1'), status: 'DONE' }],
    });
    const sendEmail = createSendEmail();

    const result = await run(client, sendEmail);

    const claimedAt =
      mutation.mock.calls[0][0].updateTasks.__args.data.reminderSentAt;

    expect(sendEmail).not.toHaveBeenCalled();
    expect(result.sentCount).toBe(0);
    expect(releaseCalls(mutation)).toEqual([
      {
        data: { reminderSentAt: null },
        filter: { id: { in: ['task-1'] }, reminderSentAt: { eq: claimedAt } },
      },
    ]);
  });

  it('does not send a stale reminder for a task rescheduled after it was read, and hands it back for the new time', async () => {
    const { client, mutation } = createClient({
      tasks: [dueTask('task-1')],
      tasksAtClaim: [
        { ...dueTask('task-1'), dueAt: '2026-12-05T15:00:00.000Z' },
      ],
    });
    const sendEmail = createSendEmail();

    await run(client, sendEmail);

    expect(sendEmail).not.toHaveBeenCalled();
    expect(releaseCalls(mutation)).toHaveLength(1);
    expect(releaseCalls(mutation)[0].filter.id).toEqual({ in: ['task-1'] });
  });

  it('builds the email from the task as claimed, not as first read', async () => {
    const { client } = createClient({
      tasks: [dueTask('task-1')],
      tasksAtClaim: [
        {
          ...dueTask('task-1', 'member-3'),
          title: 'Call Mehta',
          dueAt: '2026-12-05T10:05:00.000Z',
        },
      ],
    });
    const sendEmail = createSendEmail();

    await run(client, sendEmail);

    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendEmail.mock.calls[0][0].to).toBe('ravi@example.com');
    expect(sendEmail.mock.calls[0][0].content.subject).toContain('Call Mehta');
    expect(sendEmail.mock.calls[0][0].content.subject).toContain('10:05');
  });

  it('hands a failed send back so the next run retries it', async () => {
    const { client, mutation } = createClient({ tasks: [dueTask('task-1')] });
    const sendEmail = createSendEmail(async () => {
      throw new Error('All primary recipients are suppressed');
    });

    const result = await run(client, sendEmail);

    const claimedAt =
      mutation.mock.calls[0][0].updateTasks.__args.data.reminderSentAt;
    const release = mutation.mock.calls[1][0].updateTasks.__args;

    expect(result.failedCount).toBe(1);
    expect(release.data).toEqual({ reminderSentAt: null });
    expect(release.filter).toEqual({
      id: { in: ['task-1'] },
      reminderSentAt: { eq: claimedAt },
    });
  });

  it('skips tasks whose assignee has no email address', async () => {
    const { client, mutation } = createClient({
      tasks: [dueTask('task-1', 'member-2')],
    });
    const sendEmail = createSendEmail();

    const result = await run(client, sendEmail);

    expect(sendEmail).not.toHaveBeenCalled();
    expect(mutation).not.toHaveBeenCalled();
    expect(result.skippedCount).toBe(1);
  });

  it('ignores tasks in the read window whose reminder is not due yet', async () => {
    const { client } = createClient({
      tasks: [{ ...dueTask('task-1'), dueAt: '2026-12-06T10:00:00.000Z' }],
    });
    const sendEmail = createSendEmail();

    const result = await run(client, sendEmail);

    expect(sendEmail).not.toHaveBeenCalled();
    expect(result.dueCount).toBe(0);
  });
});
