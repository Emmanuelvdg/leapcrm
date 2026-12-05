import { WorkflowActionType } from 'twenty-shared/workflow';

import { NotificationExceptionCode } from 'src/engine/core-modules/notification/notification-exception-code.enum';
import { NotificationException } from 'src/engine/core-modules/notification/notification.exception';
import { type NotificationService } from 'src/engine/core-modules/notification/services/notification.service';
import { type UserRoleService } from 'src/engine/metadata-modules/user-role/user-role.service';
import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import {
  SendNotificationWorkflowAction,
  WORKFLOW_NOTIFICATION_SOURCE,
} from 'src/modules/workflow/workflow-executor/workflow-actions/send-notification/send-notification.workflow-action';
import { type WorkflowSendNotificationActionInput } from 'src/modules/workflow/workflow-executor/workflow-actions/send-notification/types/workflow-send-notification-action-input.type';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const WORKSPACE_ID = 'workspace-1';
const STEP_ID = 'step-1';
const MEMBER_A_ID = '0f6a3c8e-2b1d-4c5e-9a7f-1e2d3c4b5a61';
const MEMBER_B_ID = '1a2b3c4d-5e6f-4a1b-8c2d-3e4f5a6b7c82';
const OWNER_ID = '2b3c4d5e-6f7a-4b2c-9d3e-4f5a6b7c8d93';
const ROLE_ID = '3c4d5e6f-7a8b-4c3d-ae4f-5a6b7c8d9ea4';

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
        .mockResolvedValue([{ id: MEMBER_A_ID }, { id: MEMBER_B_ID }]),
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
        workspaceMemberIds: [MEMBER_A_ID],
        title: 'New lead {{trigger.name}}',
        body: 'Call them today',
        link: '/object/person/{{trigger.id}}',
        shouldSendEmail: true,
      },
      { trigger: { id: 'person-1', name: 'Priya' } },
    );

    expect(notificationService.createNotifications).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      recipientWorkspaceMemberIds: [MEMBER_A_ID],
      title: 'New lead Priya',
      body: 'Call them today',
      link: '/object/person/person-1',
      source: WORKFLOW_NOTIFICATION_SOURCE,
      shouldSendEmail: true,
    });
    expect(output).toEqual({
      result: {
        notificationIds: [`notification-${MEMBER_A_ID}`],
        recipientWorkspaceMemberIds: [MEMBER_A_ID],
      },
    });
  });

  it('notifies every member that has the selected role', async () => {
    await execute({ recipientType: 'ROLE', roleId: ROLE_ID });

    expect(
      userRoleService.getWorkspaceMembersAssignedToRole,
    ).toHaveBeenCalledWith(ROLE_ID, WORKSPACE_ID);
    expect(notificationService.createNotifications).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientWorkspaceMemberIds: [MEMBER_A_ID, MEMBER_B_ID],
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
      { trigger: { ownerId: OWNER_ID } },
    );

    expect(notificationService.createNotifications).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientWorkspaceMemberIds: [OWNER_ID],
      }),
    );
  });

  it('notifies the owner when the variable resolves to the owner record', async () => {
    await execute(
      {
        recipientType: 'RECORD_OWNER',
        recordOwnerWorkspaceMemberId: '{{trigger.owner}}',
      },
      { trigger: { owner: { id: OWNER_ID, name: 'Asha' } } },
    );

    expect(notificationService.createNotifications).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientWorkspaceMemberIds: [OWNER_ID],
      }),
    );
  });

  it('names a record owner that is not a valid id', async () => {
    await expect(
      execute(
        {
          recipientType: 'RECORD_OWNER',
          recordOwnerWorkspaceMemberId: '{{trigger.ownerName}}',
        },
        { trigger: { ownerName: 'Asha' } },
      ),
    ).rejects.toThrow(
      new WorkflowStepExecutorException(
        'Record owner id "Asha" is not a valid id',
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      ),
    );
    expect(notificationService.createNotifications).not.toHaveBeenCalled();
  });

  it('names a selected member that is not a valid id', async () => {
    await expect(
      execute({
        recipientType: 'MEMBER',
        workspaceMemberIds: [MEMBER_A_ID, 'not-an-id'],
      }),
    ).rejects.toThrow('Workspace member id "not-an-id" is not a valid id');
    expect(notificationService.createNotifications).not.toHaveBeenCalled();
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
      execute({ workspaceMemberIds: [MEMBER_A_ID], title: '' }),
    ).rejects.toBeInstanceOf(WorkflowStepExecutorException);
  });
});
