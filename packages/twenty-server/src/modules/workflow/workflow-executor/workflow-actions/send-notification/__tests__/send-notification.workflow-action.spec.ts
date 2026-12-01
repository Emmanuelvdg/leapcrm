import { WorkflowActionType } from 'twenty-shared/workflow';

import { NotificationExceptionCode } from 'src/engine/core-modules/notification/notification-exception-code.enum';
import { NotificationException } from 'src/engine/core-modules/notification/notification.exception';
import { type NotificationService } from 'src/engine/core-modules/notification/services/notification.service';
import { type UserRoleService } from 'src/engine/metadata-modules/user-role/user-role.service';
import { WorkflowStepExecutorException } from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import {
  SendNotificationWorkflowAction,
  WORKFLOW_NOTIFICATION_SOURCE,
} from 'src/modules/workflow/workflow-executor/workflow-actions/send-notification/send-notification.workflow-action';
import { type WorkflowSendNotificationActionInput } from 'src/modules/workflow/workflow-executor/workflow-actions/send-notification/types/workflow-send-notification-action-input.type';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const WORKSPACE_ID = 'workspace-1';
const STEP_ID = 'step-1';

const buildStep = (
  input: Partial<WorkflowSendNotificationActionInput>,
): WorkflowAction =>
  ({
    id: STEP_ID,
    name: 'Send Notification',
    type: WorkflowActionType.SEND_NOTIFICATION,
    valid: true,
    settings: {
      input: {
        recipientType: 'MEMBER',
        title: 'New lead',
        ...input,
      },
      outputSchema: {},
      errorHandlingOptions: {
        retryOnFailure: { value: false },
        continueOnFailure: { value: false },
      },
    },
  }) as WorkflowAction;

describe('SendNotificationWorkflowAction', () => {
  let notificationService: jest.Mocked<
    Pick<NotificationService, 'createNotifications'>
  >;
  let userRoleService: jest.Mocked<
    Pick<UserRoleService, 'getWorkspaceMembersAssignedToRole'>
  >;
  let action: SendNotificationWorkflowAction;

  const execute = (
    input: Partial<WorkflowSendNotificationActionInput>,
    context: Record<string, unknown> = {},
  ) =>
    action.execute({
      currentStepId: STEP_ID,
      steps: [buildStep(input)],
      context,
      runInfo: { workflowRunId: 'run-1', workspaceId: WORKSPACE_ID },
    });

  beforeEach(() => {
    notificationService = {
      createNotifications: jest.fn(async ({ recipientWorkspaceMemberIds }) =>
        recipientWorkspaceMemberIds.map(
          (recipientWorkspaceMemberId: string) => ({
            id: `notification-${recipientWorkspaceMemberId}`,
            recipientWorkspaceMemberId,
          }),
        ),
      ) as never,
    };
    userRoleService = {
      getWorkspaceMembersAssignedToRole: jest
        .fn()
        .mockResolvedValue([{ id: 'member-a' }, { id: 'member-b' }]),
    };
    action = new SendNotificationWorkflowAction(
      notificationService as unknown as NotificationService,
      userRoleService as unknown as UserRoleService,
    );
  });

  it('notifies the selected members with resolved variables', async () => {
    const output = await execute(
      {
        recipientType: 'MEMBER',
        workspaceMemberIds: ['member-a'],
        title: 'New lead {{trigger.name}}',
        body: 'Call them today',
        link: '/object/person/{{trigger.id}}',
        shouldSendEmail: true,
      },
      { trigger: { id: 'person-1', name: 'Priya' } },
    );

    expect(notificationService.createNotifications).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      recipientWorkspaceMemberIds: ['member-a'],
      title: 'New lead Priya',
      body: 'Call them today',
      link: '/object/person/person-1',
      source: WORKFLOW_NOTIFICATION_SOURCE,
      shouldSendEmail: true,
    });
    expect(output).toEqual({
      result: {
        notificationIds: ['notification-member-a'],
        recipientWorkspaceMemberIds: ['member-a'],
      },
    });
  });

  it('notifies every member that has the selected role', async () => {
    await execute({ recipientType: 'ROLE', roleId: 'role-sales' });

    expect(
      userRoleService.getWorkspaceMembersAssignedToRole,
    ).toHaveBeenCalledWith('role-sales', WORKSPACE_ID);
    expect(notificationService.createNotifications).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientWorkspaceMemberIds: ['member-a', 'member-b'],
      }),
    );
  });

  it('fails when notifying by role without a role', async () => {
    await expect(execute({ recipientType: 'ROLE' })).rejects.toBeInstanceOf(
      WorkflowStepExecutorException,
    );
  });

  it('notifies the owner of the triggering record', async () => {
    await execute(
      {
        recipientType: 'RECORD_OWNER',
        recordOwnerWorkspaceMemberId: '{{trigger.ownerId}}',
      },
      { trigger: { ownerId: 'member-owner' } },
    );

    expect(notificationService.createNotifications).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientWorkspaceMemberIds: ['member-owner'],
      }),
    );
  });

  it('sends nothing when the triggering record has no owner', async () => {
    const output = await execute(
      {
        recipientType: 'RECORD_OWNER',
        recordOwnerWorkspaceMemberId: '{{trigger.ownerId}}',
      },
      { trigger: { ownerId: null } },
    );

    expect(notificationService.createNotifications).toHaveBeenCalledWith(
      expect.objectContaining({ recipientWorkspaceMemberIds: [] }),
    );
    expect(output.result).toEqual({
      notificationIds: [],
      recipientWorkspaceMemberIds: [],
    });
  });

  it('turns invalid notification input into a step input error', async () => {
    notificationService.createNotifications.mockRejectedValueOnce(
      new NotificationException(
        'Notification title is required',
        NotificationExceptionCode.INVALID_NOTIFICATION_INPUT,
      ),
    );

    await expect(
      execute({ workspaceMemberIds: ['member-a'], title: '' }),
    ).rejects.toBeInstanceOf(WorkflowStepExecutorException);
  });
});
