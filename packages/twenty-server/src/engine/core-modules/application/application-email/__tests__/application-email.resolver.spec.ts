import { ApplicationEmailResolver } from 'src/engine/core-modules/application/application-email/application-email.resolver';
import { type ApplicationEmailService } from 'src/engine/core-modules/application/application-email/services/application-email.service';
import { ApplicationExceptionCode } from 'src/engine/core-modules/application/application.exception';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AuthContextUser } from 'src/engine/core-modules/auth/types/auth-context.type';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';

const WORKSPACE = { id: 'workspace-1', displayName: 'Acme' } as FlatWorkspace;
const APPLICATION = {
  id: 'application-1',
  name: 'Task reminders',
  sourcePath: 'task-reminders',
} as FlatApplication;
const OAUTH_ONLY_APPLICATION = {
  id: 'application-2',
  name: 'Third party',
  sourcePath: 'oauth-install',
} as FlatApplication;
const USER = { id: 'user-1' } as AuthContextUser;
const INPUT = {
  recipientWorkspaceMemberIds: ['20202020-0000-4000-8000-0000000000a1'],
  subject: 'Reminder',
  text: 'Hi',
  html: '<p>Hi</p>',
};

describe('ApplicationEmailResolver', () => {
  let applicationEmailService: jest.Mocked<
    Pick<ApplicationEmailService, 'sendToWorkspaceMembers'>
  >;
  let resolver: ApplicationEmailResolver;

  beforeEach(() => {
    applicationEmailService = {
      sendToWorkspaceMembers: jest.fn().mockResolvedValue(1),
    };
    resolver = new ApplicationEmailResolver(
      applicationEmailService as unknown as ApplicationEmailService,
    );
  });

  it('sends for a user-less application token, in the token workspace', async () => {
    await expect(
      resolver.sendApplicationEmail(
        APPLICATION,
        undefined,
        undefined,
        WORKSPACE,
        INPUT,
      ),
    ).resolves.toEqual({ queuedEmailCount: 1 });
    expect(applicationEmailService.sendToWorkspaceMembers).toHaveBeenCalledWith(
      { workspace: WORKSPACE, application: APPLICATION, ...INPUT },
    );
  });

  it.each([
    ['user and API key tokens', undefined, undefined, undefined],
    [
      'application tokens acting for a user (front components, OAuth codes, user-run functions)',
      APPLICATION,
      USER,
      'user-workspace-1',
    ],
    [
      'application tokens carrying only a user workspace',
      APPLICATION,
      undefined,
      'user-workspace-1',
    ],
    [
      'OAuth-only applications using client credentials',
      OAUTH_ONLY_APPLICATION,
      undefined,
      undefined,
    ],
  ])('refuses %s', async (_, application, user, userWorkspaceId) => {
    await expect(
      resolver.sendApplicationEmail(
        application,
        user,
        userWorkspaceId,
        WORKSPACE,
        INPUT,
      ),
    ).rejects.toMatchObject({ code: ApplicationExceptionCode.FORBIDDEN });
    expect(
      applicationEmailService.sendToWorkspaceMembers,
    ).not.toHaveBeenCalled();
  });
});
