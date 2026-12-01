import { render, screen } from '@testing-library/react';

import { type WorkflowSendNotificationAction } from '@/workflow/types/Workflow';
import { WorkflowEditActionSendNotification } from '@/workflow/workflow-steps/workflow-actions/send-notification-action/components/WorkflowEditActionSendNotification';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const buildAction = (
  input: Partial<WorkflowSendNotificationAction['settings']['input']>,
): WorkflowSendNotificationAction => ({
  id: 'send-notification-step',
  name: 'Send Notification',
  type: 'SEND_NOTIFICATION',
  valid: true,
  settings: {
    input: {
      recipientType: 'MEMBER',
      workspaceMemberIds: [],
      title: 'New lead assigned',
      body: '',
      link: '',
      shouldSendEmail: false,
      ...input,
    },
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: { value: false },
      continueOnFailure: { value: false },
    },
  },
});

const renderEditor = (action: WorkflowSendNotificationAction) =>
  render(
    <WorkflowEditActionSendNotification
      action={action}
      actionOptions={{ readonly: true }}
    />,
    { wrapper: getJestMetadataAndApolloMocksWrapper({ apolloMocks: [] }) },
  );

describe('WorkflowEditActionSendNotification', () => {
  it('asks for members when notifying specific members', () => {
    renderEditor(buildAction({ recipientType: 'MEMBER' }));

    expect(screen.getByText('Specific members')).toBeInTheDocument();
    expect(screen.getByText('Members')).toBeInTheDocument();
    expect(screen.queryByText('Role')).not.toBeInTheDocument();
    expect(screen.getByText('Also send email')).toBeInTheDocument();
  });

  it('asks for a role when notifying everyone with a role', () => {
    renderEditor(buildAction({ recipientType: 'ROLE' }));

    expect(screen.getByText('Everyone with a role')).toBeInTheDocument();
    expect(screen.getByText('Role')).toBeInTheDocument();
    expect(screen.queryByText('Members')).not.toBeInTheDocument();
  });

  it('asks for the owner field when notifying the record owner', () => {
    renderEditor(buildAction({ recipientType: 'RECORD_OWNER' }));

    expect(
      screen.getByText('Owner of the triggering record'),
    ).toBeInTheDocument();
    expect(screen.getByText('Owner')).toBeInTheDocument();
    expect(screen.queryByText('Members')).not.toBeInTheDocument();
  });
});
