import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest';

import { sendNotification } from '@/sdk/logic-function/notifications/send-notification';

describe('sendNotification', () => {
  let fetchSpy: MockInstance<typeof fetch>;

  beforeEach(() => {
    process.env.TWENTY_API_URL = 'https://api.test';
    process.env.TWENTY_APP_ACCESS_TOKEN = 'app-token';
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    delete process.env.TWENTY_API_URL;
    delete process.env.TWENTY_APP_ACCESS_TOKEN;
    fetchSpy.mockRestore();
  });

  it('creates notifications through the metadata API with the app token', async () => {
    const createdNotification = {
      id: 'notification-1',
      recipientWorkspaceMemberId: 'member-1',
      title: 'New lead assigned',
      body: null,
      link: '/object/person/person-1',
      source: 'Lead management',
      readAt: null,
      createdAt: '2026-12-01T00:00:00.000Z',
    };

    fetchSpy.mockResolvedValue(
      new Response(
        JSON.stringify({
          data: { createNotification: [createdNotification] },
        }),
        { status: 200 },
      ),
    );

    const notifications = await sendNotification({
      recipientWorkspaceMemberIds: ['member-1'],
      title: 'New lead assigned',
      link: '/object/person/person-1',
      shouldSendEmail: true,
    });

    expect(notifications).toEqual([createdNotification]);

    const [url, requestInit] = fetchSpy.mock.calls[0];

    expect(url).toBe('https://api.test/metadata');
    expect((requestInit?.headers as Record<string, string>).Authorization).toBe(
      'Bearer app-token',
    );

    const sentBody = JSON.parse(requestInit?.body as string);

    expect(sentBody.query).toContain('createNotification(input: $input)');
    expect(sentBody.variables).toEqual({
      input: {
        recipientWorkspaceMemberIds: ['member-1'],
        title: 'New lead assigned',
        link: '/object/person/person-1',
        shouldSendEmail: true,
      },
    });
  });

  it('surfaces GraphQL errors', async () => {
    fetchSpy.mockResolvedValue(
      new Response(
        JSON.stringify({
          errors: [
            { message: 'This endpoint requires an APPLICATION_ACCESS token.' },
          ],
        }),
        { status: 200 },
      ),
    );

    await expect(
      sendNotification({
        recipientWorkspaceMemberIds: ['member-1'],
        title: 'Hello',
      }),
    ).rejects.toThrow('sendNotification() failed');
  });
});
