import { ApplicationEmailResolver } from 'src/engine/core-modules/application/application-email/application-email.resolver';
import { type ApplicationEmailService } from 'src/engine/core-modules/application/application-email/services/application-email.service';
import { ApplicationExceptionCode } from 'src/engine/core-modules/application/application.exception';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';

const WORKSPACE = { id: 'workspace-1' } as FlatWorkspace;
const APPLICATION = { id: 'application-1' } as FlatApplication;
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

  it('sends for an application token, in the token workspace', async () => {
    await expect(
      resolver.sendApplicationEmail(APPLICATION, WORKSPACE, INPUT),
    ).resolves.toEqual({ queuedEmailCount: 1 });
    expect(applicationEmailService.sendToWorkspaceMembers).toHaveBeenCalledWith(
      { workspaceId: 'workspace-1', ...INPUT },
    );
  });

  it('refuses user and API key tokens', async () => {
    await expect(
      resolver.sendApplicationEmail(undefined, WORKSPACE, INPUT),
    ).rejects.toMatchObject({ code: ApplicationExceptionCode.FORBIDDEN });
    expect(
      applicationEmailService.sendToWorkspaceMembers,
    ).not.toHaveBeenCalled();
  });
});
