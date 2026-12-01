import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { assertUnreachable, resolveInput } from 'twenty-shared/utils';

import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/interfaces/workflow-action.interface';

import { NotificationException } from 'src/engine/core-modules/notification/notification.exception';
import { NotificationService } from 'src/engine/core-modules/notification/services/notification.service';
import { UserRoleService } from 'src/engine/metadata-modules/user-role/user-role.service';
import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { type WorkflowActionInput } from 'src/modules/workflow/workflow-executor/types/workflow-action-input';
import { type WorkflowActionOutput } from 'src/modules/workflow/workflow-executor/types/workflow-action-output.type';
import { findStepOrThrow } from 'src/modules/workflow/workflow-executor/utils/find-step-or-throw.util';
import { isWorkflowSendNotificationAction } from 'src/modules/workflow/workflow-executor/workflow-actions/send-notification/guards/is-workflow-send-notification-action.guard';
import { type WorkflowSendNotificationActionInput } from 'src/modules/workflow/workflow-executor/workflow-actions/send-notification/types/workflow-send-notification-action-input.type';

export const WORKFLOW_NOTIFICATION_SOURCE = 'Workflow';

@Injectable()
export class SendNotificationWorkflowAction implements WorkflowAction {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly userRoleService: UserRoleService,
  ) {}

  async execute({
    currentStepId,
    steps,
    context,
    runInfo,
  }: WorkflowActionInput): Promise<WorkflowActionOutput> {
    const step = findStepOrThrow({ stepId: currentStepId, steps });

    if (!isWorkflowSendNotificationAction(step)) {
      throw new WorkflowStepExecutorException(
        'Step is not a send notification action',
        WorkflowStepExecutorExceptionCode.INVALID_STEP_TYPE,
      );
    }

    const input = resolveInput(
      step.settings.input,
      context,
    ) as WorkflowSendNotificationActionInput;

    const recipientWorkspaceMemberIds = await this.resolveRecipientIds({
      input,
      workspaceId: runInfo.workspaceId,
    });

    try {
      const notifications = await this.notificationService.createNotifications({
        workspaceId: runInfo.workspaceId,
        recipientWorkspaceMemberIds,
        title: input.title,
        body: input.body,
        link: input.link,
        source: WORKFLOW_NOTIFICATION_SOURCE,
        shouldSendEmail: input.shouldSendEmail ?? false,
      });

      return {
        result: {
          notificationIds: notifications.map((notification) => notification.id),
          recipientWorkspaceMemberIds: notifications.map(
            (notification) => notification.recipientWorkspaceMemberId,
          ),
        },
      };
    } catch (error) {
      if (error instanceof NotificationException) {
        throw new WorkflowStepExecutorException(
          error.message,
          WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
        );
      }

      throw error;
    }
  }

  private async resolveRecipientIds({
    input,
    workspaceId,
  }: {
    input: WorkflowSendNotificationActionInput;
    workspaceId: string;
  }): Promise<string[]> {
    switch (input.recipientType) {
      case 'MEMBER':
        return (input.workspaceMemberIds ?? []).filter(isNonEmptyString);
      case 'ROLE': {
        if (!isNonEmptyString(input.roleId)) {
          throw new WorkflowStepExecutorException(
            'A role is required to notify by role',
            WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
          );
        }

        const workspaceMembers =
          await this.userRoleService.getWorkspaceMembersAssignedToRole(
            input.roleId,
            workspaceId,
          );

        return workspaceMembers.map((workspaceMember) => workspaceMember.id);
      }
      // An unassigned record is a normal case, so an empty owner sends nothing
      // instead of failing the run.
      case 'RECORD_OWNER':
        return isNonEmptyString(input.recordOwnerWorkspaceMemberId)
          ? [input.recordOwnerWorkspaceMemberId]
          : [];
      default:
        return assertUnreachable(
          input.recipientType,
          `Unknown notification recipient type ${input.recipientType}`,
        );
    }
  }
}
