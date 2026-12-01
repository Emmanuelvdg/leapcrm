import { UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { Args, Int, Mutation, Query } from '@nestjs/graphql';

import { isNonEmptyString } from '@sniptt/guards';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { CreateNotificationInput } from 'src/engine/core-modules/notification/dtos/create-notification.input';
import { NotificationDTO } from 'src/engine/core-modules/notification/dtos/notification.dto';
import { NotificationGraphqlApiExceptionInterceptor } from 'src/engine/core-modules/notification/interceptors/notification-graphql-api-exception.interceptor';
import { NotificationExceptionCode } from 'src/engine/core-modules/notification/notification-exception-code.enum';
import { NotificationException } from 'src/engine/core-modules/notification/notification.exception';
import { NotificationService } from 'src/engine/core-modules/notification/services/notification.service';
import { toNotificationDTO } from 'src/engine/core-modules/notification/utils/to-notification-dto.util';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthWorkspaceMemberId } from 'src/engine/decorators/auth/auth-workspace-member-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { WorkspaceAuthGuard } from 'src/engine/guards/workspace-auth.guard';

const assertWorkspaceMemberId = (
  workspaceMemberId: string | undefined,
): string => {
  if (!isNonEmptyString(workspaceMemberId)) {
    throw new NotificationException(
      'Notifications can only be read by a workspace member',
      NotificationExceptionCode.WORKSPACE_MEMBER_REQUIRED,
    );
  }

  return workspaceMemberId;
};

// Reads and writes are always pinned to the caller's own workspace member,
// which is what keeps one user from seeing or marking another's notifications.
@UseGuards(WorkspaceAuthGuard, NoPermissionGuard)
@UseInterceptors(NotificationGraphqlApiExceptionInterceptor)
@UsePipes(ResolverValidationPipe)
@MetadataResolver(() => NotificationDTO)
export class NotificationResolver {
  constructor(private readonly notificationService: NotificationService) {}

  @Query(() => [NotificationDTO])
  async myNotifications(
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthWorkspaceMemberId() workspaceMemberId: string | undefined,
    @Args('isUnreadOnly', { type: () => Boolean, nullable: true })
    isUnreadOnly?: boolean,
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
  ): Promise<NotificationDTO[]> {
    const notifications = await this.notificationService.findForWorkspaceMember(
      {
        workspaceId: workspace.id,
        workspaceMemberId: assertWorkspaceMemberId(workspaceMemberId),
        isUnreadOnly: isUnreadOnly ?? false,
        limit: limit ?? undefined,
      },
    );

    return notifications.map(toNotificationDTO);
  }

  @Query(() => Int)
  async myUnreadNotificationCount(
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthWorkspaceMemberId() workspaceMemberId: string | undefined,
  ): Promise<number> {
    return this.notificationService.countUnreadForWorkspaceMember({
      workspaceId: workspace.id,
      workspaceMemberId: assertWorkspaceMemberId(workspaceMemberId),
    });
  }

  @Mutation(() => Int)
  async markNotificationsAsRead(
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthWorkspaceMemberId() workspaceMemberId: string | undefined,
    @Args('notificationIds', { type: () => [UUIDScalarType] })
    notificationIds: string[],
  ): Promise<number> {
    return this.notificationService.markAsRead({
      workspaceId: workspace.id,
      workspaceMemberId: assertWorkspaceMemberId(workspaceMemberId),
      notificationIds,
    });
  }

  @Mutation(() => Int)
  async markAllNotificationsAsRead(
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthWorkspaceMemberId() workspaceMemberId: string | undefined,
  ): Promise<number> {
    return this.notificationService.markAsRead({
      workspaceId: workspace.id,
      workspaceMemberId: assertWorkspaceMemberId(workspaceMemberId),
    });
  }

  // Only installed apps may create notifications through the API, so a user
  // token cannot be used to send arbitrary alerts to colleagues.
  @Mutation(() => [NotificationDTO])
  async createNotification(
    @AuthApplication() application: FlatApplication,
    @AuthWorkspace() workspace: FlatWorkspace,
    @Args('input') input: CreateNotificationInput,
  ): Promise<NotificationDTO[]> {
    const notifications = await this.notificationService.createNotifications({
      workspaceId: workspace.id,
      recipientWorkspaceMemberIds: input.recipientWorkspaceMemberIds,
      title: input.title,
      body: input.body,
      link: input.link,
      source: application.name,
      shouldSendEmail: input.shouldSendEmail ?? false,
    });

    return notifications.map(toNotificationDTO);
  }
}
