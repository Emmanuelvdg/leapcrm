import { UseFilters, UseGuards, UsePipes } from '@nestjs/common';
import { Args, Mutation } from '@nestjs/graphql';

import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { SendApplicationEmailOutputDTO } from 'src/engine/core-modules/application/application-email/dtos/send-application-email-output.dto';
import { SendApplicationEmailInputDTO } from 'src/engine/core-modules/application/application-email/dtos/send-application-email.input';
import { ApplicationEmailService } from 'src/engine/core-modules/application/application-email/services/application-email.service';
import { ApplicationExceptionFilter } from 'src/engine/core-modules/application/application-exception-filter';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { WorkspaceAuthGuard } from 'src/engine/guards/workspace-auth.guard';

// No role permission is required: recipients are limited to members of the
// app's workspace and the sender is always the server's own address, so an
// installed app can at most mail colleagues, which an admin already accepted
// by installing it.
@UseGuards(WorkspaceAuthGuard, NoPermissionGuard)
@UseFilters(ApplicationExceptionFilter)
@UsePipes(ResolverValidationPipe)
@MetadataResolver()
export class ApplicationEmailResolver {
  constructor(
    private readonly applicationEmailService: ApplicationEmailService,
  ) {}

  // Application tokens only, so a user or API key token cannot use the
  // server's transactional mailer to send arbitrary mail to colleagues.
  @Mutation(() => SendApplicationEmailOutputDTO)
  async sendApplicationEmail(
    @AuthApplication({ allowUndefined: true })
    application: FlatApplication | undefined,
    @AuthWorkspace() workspace: FlatWorkspace,
    @Args('input') input: SendApplicationEmailInputDTO,
  ): Promise<SendApplicationEmailOutputDTO> {
    if (!isDefined(application)) {
      throw new ApplicationException(
        'Only applications can send emails through this endpoint',
        ApplicationExceptionCode.FORBIDDEN,
      );
    }

    const queuedEmailCount =
      await this.applicationEmailService.sendToWorkspaceMembers({
        workspaceId: workspace.id,
        recipientWorkspaceMemberIds: input.recipientWorkspaceMemberIds,
        subject: input.subject,
        text: input.text,
        html: input.html,
      });

    return { queuedEmailCount };
  }
}
