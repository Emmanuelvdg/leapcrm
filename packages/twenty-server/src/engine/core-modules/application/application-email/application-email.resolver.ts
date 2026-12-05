import { UseFilters, UseGuards, UsePipes } from '@nestjs/common';
import { Args, Mutation } from '@nestjs/graphql';

import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { SendApplicationEmailOutputDTO } from 'src/engine/core-modules/application/application-email/dtos/send-application-email-output.dto';
import { SendApplicationEmailInputDTO } from 'src/engine/core-modules/application/application-email/dtos/send-application-email.input';
import { ApplicationEmailService } from 'src/engine/core-modules/application/application-email/services/application-email.service';
import { ApplicationExceptionFilter } from 'src/engine/core-modules/application/application-exception-filter';
import { OAUTH_INSTALL_SOURCE_PATH } from 'src/engine/core-modules/application/application-oauth/constants/oauth-install-source-path.constant';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AuthContextUser } from 'src/engine/core-modules/auth/types/auth-context.type';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { ThrottlerGraphqlApiExceptionFilter } from 'src/engine/core-modules/throttler/filters/throttler-graphql-api-exception.filter';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthUser } from 'src/engine/decorators/auth/auth-user.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { WorkspaceAuthGuard } from 'src/engine/guards/workspace-auth.guard';

const throwForbidden = (message: string): never => {
  throw new ApplicationException(message, ApplicationExceptionCode.FORBIDDEN);
};

// No role permission is required: recipients are limited to members of the
// app's workspace and the sender is always the server's own address, so an
// installed app can at most mail colleagues, which an admin already accepted
// by installing it.
@UseGuards(WorkspaceAuthGuard, NoPermissionGuard)
@UseFilters(ApplicationExceptionFilter, ThrottlerGraphqlApiExceptionFilter)
@UsePipes(ResolverValidationPipe)
@MetadataResolver()
export class ApplicationEmailResolver {
  constructor(
    private readonly applicationEmailService: ApplicationEmailService,
  ) {}

  // Only user-less application tokens, i.e. the app's own server-side code
  // (cron, database events). A token carrying a user comes from a front
  // component, an OAuth authorization a member granted to a third party, or a
  // user-run function, and must not reach the transactional mailer.
  @Mutation(() => SendApplicationEmailOutputDTO)
  async sendApplicationEmail(
    @AuthApplication({ allowUndefined: true })
    application: FlatApplication | undefined,
    @AuthUser({ allowUndefined: true }) user: AuthContextUser | undefined,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
    @AuthWorkspace() workspace: FlatWorkspace,
    @Args('input') input: SendApplicationEmailInputDTO,
  ): Promise<SendApplicationEmailOutputDTO> {
    if (!isDefined(application)) {
      return throwForbidden(
        'Only applications can send emails through this endpoint',
      );
    }

    if (isDefined(user) || isDefined(userWorkspaceId)) {
      return throwForbidden(
        'Application tokens acting for a user cannot send emails through this endpoint',
      );
    }

    // An OAuth-only client mints user-less tokens through client_credentials
    // with a secret held outside the workspace, without any installed code.
    if (application.sourcePath === OAUTH_INSTALL_SOURCE_PATH) {
      return throwForbidden(
        'OAuth-only applications cannot send emails through this endpoint',
      );
    }

    const queuedEmailCount =
      await this.applicationEmailService.sendToWorkspaceMembers({
        workspace,
        application,
        recipientWorkspaceMemberIds: input.recipientWorkspaceMemberIds,
        subject: input.subject,
        text: input.text,
        html: input.html,
      });

    return { queuedEmailCount };
  }
}
