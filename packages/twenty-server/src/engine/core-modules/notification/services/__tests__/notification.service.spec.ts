import { type Repository } from 'typeorm';

import { type WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { type EmailService } from 'src/engine/core-modules/email/email.service';
import { type NotificationEntity } from 'src/engine/core-modules/notification/entities/notification.entity';
import { NotificationException } from 'src/engine/core-modules/notification/notification.exception';
import {
  NOTIFICATION_LIST_MAX_LIMIT,
  NotificationService,
} from 'src/engine/core-modules/notification/services/notification.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { type GlobalWorkspaceOrmManager } from 'src/engine/twenty-orm/global-workspace-datasource/global-workspace-orm.manager';
import { type WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

const WORKSPACE_ID = '20202020-0000-4000-8000-000000000001';
const ALICE_ID = '20202020-0000-4000-8000-0000000000a1';
const BOB_ID = '20202020-0000-4000-8000-0000000000b2';

const workspaceMembers = [
  { id: ALICE_ID, userEmail: 'alice@example.com' },
  { id: BOB_ID, userEmail: '' },
];

describe('NotificationService', () => {
  let notificationRepository: jest.Mocked<
    Pick<
      WorkspaceScopedRepository<NotificationEntity>,
      'insertAndReturnMany' | 'find' | 'count' | 'update'
    >
  >;
  let workspaceMemberFind: jest.Mock;
  let emailService: jest.Mocked<Pick<EmailService, 'send'>>;
  let service: NotificationService;

  beforeEach(() => {
    notificationRepository = {
      insertAndReturnMany: jest.fn(async (_workspaceId, entities) =>
        entities.map((entity: { recipientWorkspaceMemberId: string }) => ({
          id: `notification-for-${entity.recipientWorkspaceMemberId}`,
          ...entity,
        })),
      ) as never,
      find: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(3),
      update: jest.fn().mockResolvedValue({ affected: 2 }),
    };

    workspaceMemberFind = jest.fn(async ({ where }) =>
      workspaceMembers.filter((workspaceMember) =>
        where.id.value.includes(workspaceMember.id),
      ),
    );

    const globalWorkspaceOrmManager = {
      executeInWorkspaceContext: jest.fn(async (callback) => callback()),
      getRepository: jest.fn().mockResolvedValue({ find: workspaceMemberFind }),
    };

    emailService = { send: jest.fn().mockResolvedValue(undefined) };

    const workspaceRepository = {
      findOne: jest.fn().mockResolvedValue({ id: WORKSPACE_ID }),
    };

    const workspaceDomainsService = {
      buildWorkspaceURL: jest.fn(() => new URL('https://acme.clicksy.test/')),
    };

    const twentyConfigService = {
      get: jest.fn((key: string) =>
        key === 'EMAIL_FROM_NAME' ? 'clicksy.ai' : 'noreply@clicksy.test',
      ),
    };

    service = new NotificationService(
      notificationRepository as unknown as WorkspaceScopedRepository<NotificationEntity>,
      workspaceRepository as unknown as Repository<WorkspaceEntity>,
      globalWorkspaceOrmManager as unknown as GlobalWorkspaceOrmManager,
      emailService as unknown as EmailService,
      workspaceDomainsService as unknown as WorkspaceDomainsService,
      twentyConfigService as unknown as TwentyConfigService,
    );
  });

  describe('createNotifications', () => {
    it('creates one notification per existing workspace member and drops unknown or duplicate ids', async () => {
      const notifications = await service.createNotifications({
        workspaceId: WORKSPACE_ID,
        recipientWorkspaceMemberIds: [ALICE_ID, ALICE_ID, 'unknown-member'],
        title: '  New lead assigned  ',
        body: 'Priya from Acme',
        link: '/object/person/123',
        source: 'Workflow',
      });

      expect(notifications).toHaveLength(1);
      expect(notificationRepository.insertAndReturnMany).toHaveBeenCalledTimes(
        1,
      );
      expect(notificationRepository.insertAndReturnMany).toHaveBeenCalledWith(
        WORKSPACE_ID,
        [
          {
            recipientWorkspaceMemberId: ALICE_ID,
            title: 'New lead assigned',
            body: 'Priya from Acme',
            link: '/object/person/123',
            source: 'Workflow',
          },
        ],
      );
      expect(emailService.send).not.toHaveBeenCalled();
    });

    it('returns no notifications when no recipient is a workspace member', async () => {
      const notifications = await service.createNotifications({
        workspaceId: WORKSPACE_ID,
        recipientWorkspaceMemberIds: [],
        title: 'Hello',
      });

      expect(notifications).toEqual([]);
      expect(workspaceMemberFind).not.toHaveBeenCalled();
      expect(notificationRepository.insertAndReturnMany).not.toHaveBeenCalled();
    });

    it('rejects an empty title', async () => {
      await expect(
        service.createNotifications({
          workspaceId: WORKSPACE_ID,
          recipientWorkspaceMemberIds: [ALICE_ID],
          title: '   ',
        }),
      ).rejects.toBeInstanceOf(NotificationException);
    });

    it('rejects a link with a script-capable scheme', async () => {
      await expect(
        service.createNotifications({
          workspaceId: WORKSPACE_ID,
          recipientWorkspaceMemberIds: [ALICE_ID],
          title: 'Hello',
          link: 'javascript:alert(1)',
        }),
      ).rejects.toBeInstanceOf(NotificationException);
    });

    it('emails recipients that have an email with an absolute workspace link', async () => {
      await service.createNotifications({
        workspaceId: WORKSPACE_ID,
        recipientWorkspaceMemberIds: [ALICE_ID, BOB_ID],
        title: 'Deal at risk',
        body: 'Acme renewal',
        link: '/object/opportunity/42',
        shouldSendEmail: true,
      });

      expect(notificationRepository.insertAndReturnMany).toHaveBeenCalledTimes(
        1,
      );
      expect(
        notificationRepository.insertAndReturnMany.mock.calls[0][1],
      ).toHaveLength(2);
      expect(emailService.send).toHaveBeenCalledTimes(1);
      expect(emailService.send).toHaveBeenCalledWith({
        to: 'alice@example.com',
        from: 'clicksy.ai <noreply@clicksy.test>',
        subject: 'Deal at risk',
        text: 'Acme renewal\n\nhttps://acme.clicksy.test/object/opportunity/42',
      });
    });
  });

  describe('email links', () => {
    const sendWithLink = async (link: string) => {
      await service.createNotifications({
        workspaceId: WORKSPACE_ID,
        recipientWorkspaceMemberIds: [ALICE_ID],
        title: 'Deal at risk',
        link,
        shouldSendEmail: true,
      });

      return emailService.send.mock.calls[0][0].text;
    };

    it('keeps the query string and hash of an in-app link', async () => {
      await expect(
        sendWithLink('/objects/people?viewId=view-1#section'),
      ).resolves.toBe(
        'https://acme.clicksy.test/objects/people?viewId=view-1#section',
      );
    });
  });

  describe('reading and marking', () => {
    it('lists only the given member notifications, newest first, with a capped limit', async () => {
      await service.findForWorkspaceMember({
        workspaceId: WORKSPACE_ID,
        workspaceMemberId: ALICE_ID,
        isUnreadOnly: true,
        limit: 10_000,
      });

      expect(notificationRepository.find).toHaveBeenCalledWith(WORKSPACE_ID, {
        where: {
          recipientWorkspaceMemberId: ALICE_ID,
          readAt: expect.anything(),
        },
        order: { createdAt: 'DESC' },
        take: NOTIFICATION_LIST_MAX_LIMIT,
      });
    });

    it('marks only the member own unread notifications as read', async () => {
      const affected = await service.markAsRead({
        workspaceId: WORKSPACE_ID,
        workspaceMemberId: ALICE_ID,
        notificationIds: ['notification-1', 'notification-2'],
      });

      expect(affected).toBe(2);

      const [workspaceId, criteria, partialEntity] =
        notificationRepository.update.mock.calls[0];

      expect(workspaceId).toBe(WORKSPACE_ID);
      expect(criteria).toMatchObject({ recipientWorkspaceMemberId: ALICE_ID });
      expect(criteria).toHaveProperty('id');
      expect(partialEntity).toEqual({ readAt: expect.any(Date) });
    });

    it('marks all of the member notifications when no ids are given', async () => {
      await service.markAsRead({
        workspaceId: WORKSPACE_ID,
        workspaceMemberId: BOB_ID,
      });

      const [, criteria] = notificationRepository.update.mock.calls[0];

      expect(criteria).toMatchObject({ recipientWorkspaceMemberId: BOB_ID });
      expect(criteria).not.toHaveProperty('id');
    });

    it('does nothing for an empty id list', async () => {
      const affected = await service.markAsRead({
        workspaceId: WORKSPACE_ID,
        workspaceMemberId: ALICE_ID,
        notificationIds: [],
      });

      expect(affected).toBe(0);
      expect(notificationRepository.update).not.toHaveBeenCalled();
    });
  });
});
