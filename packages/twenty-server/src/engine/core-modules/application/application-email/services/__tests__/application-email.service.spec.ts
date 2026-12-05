import {
  APPLICATION_EMAIL_MAX_RECIPIENTS,
  APPLICATION_EMAIL_RECIPIENT_THROTTLE_LIMIT,
} from 'src/engine/core-modules/application/application-email/constants/application-email.constant';
import { ApplicationEmailService } from 'src/engine/core-modules/application/application-email/services/application-email.service';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { type CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { type EmailService } from 'src/engine/core-modules/email/email.service';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type GlobalWorkspaceOrmManager } from 'src/engine/twenty-orm/global-workspace-datasource/global-workspace-orm.manager';

const WORKSPACE_ID = '20202020-0000-4000-8000-000000000001';
const WORKSPACE = { id: WORKSPACE_ID, displayName: 'Acme Sales' };
const APPLICATION = { id: 'application-1', name: 'Task reminders' };
const ALICE_ID = '20202020-0000-4000-8000-0000000000a1';
const BOB_ID = '20202020-0000-4000-8000-0000000000b2';
const CAROL_ID = '20202020-0000-4000-8000-0000000000c3';
const OUTSIDER_ID = '20202020-0000-4000-8000-0000000000d4';

// Stands in for the workspace member table of WORKSPACE_ID; OUTSIDER_ID is
// not in it.
const workspaceMembers = [
  { id: ALICE_ID, userEmail: 'alice@example.com' },
  { id: BOB_ID, userEmail: '' },
  { id: CAROL_ID, userEmail: 'Alice@Example.com' },
];

describe('ApplicationEmailService', () => {
  let workspaceMemberFind: jest.Mock;
  let getRepository: jest.Mock;
  let emailService: jest.Mocked<Pick<EmailService, 'send'>>;
  let service: ApplicationEmailService;

  beforeEach(() => {
    workspaceMemberFind = jest.fn(async ({ where }) =>
      workspaceMembers.filter((workspaceMember) =>
        where.id.value.includes(workspaceMember.id),
      ),
    );
    getRepository = jest.fn().mockResolvedValue({ find: workspaceMemberFind });

    const globalWorkspaceOrmManager = {
      executeInWorkspaceContext: jest.fn(async (callback) => callback()),
      getRepository,
    };

    emailService = { send: jest.fn().mockResolvedValue(undefined) };

    const twentyConfigService = {
      get: jest.fn((key: string) =>
        key === 'EMAIL_FROM_NAME' ? 'clicksy.ai' : 'noreply@clicksy.test',
      ),
    };

    const cacheEntries = new Map<string, unknown>();
    const cacheStorage = {
      get: jest.fn(async (key: string) => cacheEntries.get(key)),
      set: jest.fn(async (key: string, value: unknown) => {
        cacheEntries.set(key, value);
      }),
    };

    service = new ApplicationEmailService(
      globalWorkspaceOrmManager as unknown as GlobalWorkspaceOrmManager,
      emailService as unknown as EmailService,
      twentyConfigService as unknown as TwentyConfigService,
      new ThrottlerService(cacheStorage as unknown as CacheStorageService),
    );
  });

  it('queues one email per member address from the server sender', async () => {
    const queuedEmailCount = await service.sendToWorkspaceMembers({
      workspace: WORKSPACE,
      application: APPLICATION,
      recipientWorkspaceMemberIds: [ALICE_ID],
      subject: 'Reminder: Call Priya',
      text: 'Call Priya at 10:00',
      html: '<p>Call Priya at 10:00</p>',
    });

    expect(queuedEmailCount).toBe(1);
    expect(getRepository).toHaveBeenCalledWith(
      WORKSPACE_ID,
      'workspaceMember',
      { shouldBypassPermissionChecks: true },
    );
    expect(emailService.send).toHaveBeenCalledTimes(1);
    expect(emailService.send).toHaveBeenCalledWith({
      from: '"Task reminders via clicksy.ai" <noreply@clicksy.test>',
      to: 'alice@example.com',
      subject: 'Reminder: Call Priya',
      text: 'Call Priya at 10:00\n\n--\nThis email was sent by the Task reminders app installed in the Acme Sales workspace.',
      html: expect.stringMatching(
        /^<p>Call Priya at 10:00<\/p><hr .*>This email was sent by the Task reminders app installed in the Acme Sales workspace\.<\/p>$/,
      ),
    });
  });

  it('names the app in the sender and footer without letting it break the headers', async () => {
    await service.sendToWorkspaceMembers({
      workspace: { id: WORKSPACE_ID, displayName: undefined },
      application: {
        id: 'application-2',
        name: 'Password <reset> "Team"\r\nBcc: x@example.com & Co',
      },
      recipientWorkspaceMemberIds: [ALICE_ID],
      subject: 'Hello',
      text: 'Hi',
      html: '<html><body><p>Hi</p></body></html>',
    });

    const sentEmail = emailService.send.mock.calls[0][0];

    expect(sentEmail.from).toBe(
      '"Password reset Team Bcc: x@example.com & Co via clicksy.ai" <noreply@clicksy.test>',
    );
    expect(sentEmail.text).toBe(
      'Hi\n\n--\nThis email was sent by the Password reset Team Bcc: x@example.com & Co app installed in your workspace.',
    );
    expect(sentEmail.html).toMatch(
      /^<html><body><p>Hi<\/p><hr .*>This email was sent by the Password reset Team Bcc: x@example\.com &amp; Co app installed in your workspace\.<\/p><\/body><\/html>$/,
    );
  });

  it('stops queuing once the app used up its hourly recipients in the workspace', async () => {
    const sendOnce = () =>
      service.sendToWorkspaceMembers({
        workspace: WORKSPACE,
        application: APPLICATION,
        recipientWorkspaceMemberIds: [ALICE_ID],
        subject: 'Hello',
        text: 'Hi',
      });

    for (
      let sentCount = 0;
      sentCount < APPLICATION_EMAIL_RECIPIENT_THROTTLE_LIMIT;
      sentCount++
    ) {
      await sendOnce();
    }

    await expect(sendOnce()).rejects.toThrow(
      `Limit reached (${APPLICATION_EMAIL_RECIPIENT_THROTTLE_LIMIT} tokens per 3600000 ms)`,
    );
    expect(emailService.send).toHaveBeenCalledTimes(
      APPLICATION_EMAIL_RECIPIENT_THROTTLE_LIMIT,
    );

    // Another app in the same workspace has its own allowance.
    await expect(
      service.sendToWorkspaceMembers({
        workspace: WORKSPACE,
        application: { id: 'application-2', name: 'Other app' },
        recipientWorkspaceMemberIds: [ALICE_ID],
        subject: 'Hello',
        text: 'Hi',
      }),
    ).resolves.toBe(1);
  });

  it('only mails workspace members with an email, once per address', async () => {
    const queuedEmailCount = await service.sendToWorkspaceMembers({
      workspace: WORKSPACE,
      application: APPLICATION,
      recipientWorkspaceMemberIds: [
        ALICE_ID,
        ALICE_ID,
        BOB_ID,
        CAROL_ID,
        OUTSIDER_ID,
      ],
      subject: 'Digest',
      text: 'Your tasks',
    });

    expect(queuedEmailCount).toBe(1);
    expect(workspaceMemberFind.mock.calls[0][0].where.id.value).toEqual([
      ALICE_ID,
      BOB_ID,
      CAROL_ID,
      OUTSIDER_ID,
    ]);
    expect(emailService.send).toHaveBeenCalledTimes(1);
    expect(emailService.send.mock.calls[0][0]).not.toHaveProperty('html');
  });

  it('sends nothing when no recipient is a workspace member', async () => {
    const queuedEmailCount = await service.sendToWorkspaceMembers({
      workspace: WORKSPACE,
      application: APPLICATION,
      recipientWorkspaceMemberIds: [OUTSIDER_ID],
      subject: 'Hello',
      text: 'Hi',
    });

    expect(queuedEmailCount).toBe(0);
    expect(emailService.send).not.toHaveBeenCalled();
  });

  it('keeps line breaks out of the subject header', async () => {
    await service.sendToWorkspaceMembers({
      workspace: WORKSPACE,
      application: APPLICATION,
      recipientWorkspaceMemberIds: [ALICE_ID],
      subject: 'Hello\r\nBcc: someone@example.com',
      text: 'Hi',
    });

    expect(emailService.send.mock.calls[0][0].subject).toBe(
      'Hello Bcc: someone@example.com',
    );
  });

  it('rejects more recipients than one call may reach', async () => {
    const recipientWorkspaceMemberIds = Array.from(
      { length: APPLICATION_EMAIL_MAX_RECIPIENTS + 1 },
      (_, index) =>
        `20202020-0000-4000-8000-${String(index).padStart(12, '0')}`,
    );

    await expect(
      service.sendToWorkspaceMembers({
        workspace: WORKSPACE,
        application: APPLICATION,
        recipientWorkspaceMemberIds,
        subject: 'Hello',
        text: 'Hi',
      }),
    ).rejects.toMatchObject({ code: ApplicationExceptionCode.INVALID_INPUT });
    expect(workspaceMemberFind).not.toHaveBeenCalled();
    expect(emailService.send).not.toHaveBeenCalled();
  });

  it.each([
    ['a blank subject', { subject: ' \n ', text: 'Hi' }],
    ['a blank text', { subject: 'Hello', text: '   ' }],
    ['an oversized subject', { subject: 'a'.repeat(256), text: 'Hi' }],
    ['an oversized text', { subject: 'Hello', text: 'a'.repeat(100_001) }],
    [
      'an oversized html',
      { subject: 'Hello', text: 'Hi', html: 'a'.repeat(200_001) },
    ],
  ])('rejects %s', async (_, content) => {
    const sending = service.sendToWorkspaceMembers({
      workspace: WORKSPACE,
      application: APPLICATION,
      recipientWorkspaceMemberIds: [ALICE_ID],
      ...content,
    });

    await expect(sending).rejects.toBeInstanceOf(ApplicationException);
    await expect(sending).rejects.toMatchObject({
      code: ApplicationExceptionCode.INVALID_INPUT,
    });
    expect(emailService.send).not.toHaveBeenCalled();
  });

  it('fails when an email cannot be queued, so the app can retry', async () => {
    emailService.send.mockRejectedValueOnce(new Error('Redis is down'));

    await expect(
      service.sendToWorkspaceMembers({
        workspace: WORKSPACE,
        application: APPLICATION,
        recipientWorkspaceMemberIds: [ALICE_ID],
        subject: 'Hello',
        text: 'Hi',
      }),
    ).rejects.toThrow('Redis is down');
  });
});
