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
  taskTargets: { edges: [] },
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
];

const connection = <TNode>(nodes: TNode[]) => ({
  edges: nodes.map((node) => ({ node })),
  pageInfo: { hasNextPage: false, endCursor: null },
});

type UpdateTasksRequest = {
  updateTasks: {
    __args: {
      filter: { id: { in: string[] }; reminderSentAt: unknown };
      data: { reminderSentAt: string | null };
    };
  };
};

const createClient = ({
  tasks,
  claimedIds,
}: {
  tasks: ReminderTaskNode[];
  claimedIds?: string[];
}) => {
  const query = vi.fn(async (request: Record<string, unknown>) =>
    'tasks' in request
      ? { tasks: connection(tasks) }
      : { workspaceMembers: connection(MEMBERS) },
  );
  const mutation = vi.fn(async (request: UpdateTasksRequest) => {
    const { filter, data } = request.updateTasks.__args;
    const isClaim = data.reminderSentAt !== null;
    const matchedIds =
      isClaim && claimedIds
        ? filter.id.in.filter((id) => claimedIds.includes(id))
        : filter.id.in;

    return { updateTasks: matchedIds.map((id) => ({ id })) };
  });

  return {
    client: { query, mutation } as unknown as CoreApiClient,
    mutation,
  };
};

const createSendEmail = (implementation?: () => Promise<void>) =>
  vi.fn<SendEmail>(implementation ?? (async () => {}));

const run = (client: CoreApiClient, sendEmail: SendEmail) =>
  runDueReminders({
    client,
    sendEmail,
    baseUrl: 'https://acme.clicksy.ai',
    defaultTimeZone: 'UTC',
    now: NOW,
  });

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
