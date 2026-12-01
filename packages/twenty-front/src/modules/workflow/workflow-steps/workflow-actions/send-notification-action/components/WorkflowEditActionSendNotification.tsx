import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { FormBooleanFieldToggleInput } from '@/object-record/record-field/ui/form-types/components/FormBooleanFieldToggleInput';
import { FormMultiSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormMultiSelectFieldInput';
import { FormSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormSelectFieldInput';
import { FormTextFieldInput } from '@/object-record/record-field/ui/form-types/components/FormTextFieldInput';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type WorkflowSendNotificationAction } from '@/workflow/types/Workflow';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { WorkflowStepFooter } from '@/workflow/workflow-steps/components/WorkflowStepFooter';
import { WorkflowVariablePicker } from '@/workflow/workflow-variables/components/WorkflowVariablePicker';
import { useQuery } from '@apollo/client/react';
import { t } from '@lingui/core/macro';
import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type SelectOption } from 'twenty-ui/input';
import { useDebouncedCallback } from 'use-debounce';
import { GetRolesDocument } from '~/generated-metadata/graphql';

type SendNotificationFormData =
  WorkflowSendNotificationAction['settings']['input'];

type WorkflowEditActionSendNotificationProps = {
  action: WorkflowSendNotificationAction;
  actionOptions:
    | {
        readonly: true;
      }
    | {
        readonly?: false;
        onActionUpdate: (action: WorkflowSendNotificationAction) => void;
      };
};

const isRecipientType = (
  value: string | null,
): value is SendNotificationFormData['recipientType'] =>
  value === 'MEMBER' || value === 'ROLE' || value === 'RECORD_OWNER';

export const WorkflowEditActionSendNotification = ({
  action,
  actionOptions,
}: WorkflowEditActionSendNotificationProps) => {
  const [formData, setFormData] = useState<SendNotificationFormData>(
    action.settings.input,
  );

  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );

  const { data: rolesData } = useQuery(GetRolesDocument);

  const recipientTypeOptions: SelectOption<string>[] = [
    { label: t`Specific members`, value: 'MEMBER' },
    { label: t`Everyone with a role`, value: 'ROLE' },
    { label: t`Owner of the triggering record`, value: 'RECORD_OWNER' },
  ];

  const workspaceMemberOptions: SelectOption<string>[] =
    currentWorkspaceMembers.map((workspaceMember) => ({
      label:
        `${workspaceMember.name.firstName} ${workspaceMember.name.lastName}`.trim() ||
        workspaceMember.userEmail,
      value: workspaceMember.id,
    }));

  const roleOptions: SelectOption<string>[] = (rolesData?.getRoles ?? [])
    .filter((role) => role.canBeAssignedToUsers)
    .map((role) => ({ label: role.label, value: role.id }));

  const saveAction = useDebouncedCallback(
    (nextFormData: SendNotificationFormData) => {
      if (actionOptions.readonly === true) {
        return;
      }

      actionOptions.onActionUpdate({
        ...action,
        settings: {
          ...action.settings,
          input: nextFormData,
        },
      });
    },
    1_000,
  );

  useEffect(() => {
    return () => {
      saveAction.flush();
    };
  }, [saveAction]);

  const handleFieldChange = (
    partialFormData: Partial<SendNotificationFormData>,
  ) => {
    const nextFormData = { ...formData, ...partialFormData };

    setFormData(nextFormData);
    saveAction(nextFormData);
  };

  return (
    <>
      <WorkflowStepBody>
        <FormSelectFieldInput
          label={t`Notify`}
          defaultValue={formData.recipientType}
          options={recipientTypeOptions}
          onChange={(value) => {
            if (isRecipientType(value)) {
              handleFieldChange({ recipientType: value });
            }
          }}
          readonly={actionOptions.readonly}
        />
        {formData.recipientType === 'MEMBER' && (
          <FormMultiSelectFieldInput
            label={t`Members`}
            placeholder={t`Select members`}
            defaultValue={formData.workspaceMemberIds ?? []}
            options={workspaceMemberOptions}
            onChange={(value) => {
              if (Array.isArray(value) || !isDefined(value)) {
                handleFieldChange({ workspaceMemberIds: value ?? [] });
              }
            }}
            readonly={actionOptions.readonly}
          />
        )}
        {formData.recipientType === 'ROLE' && (
          <FormSelectFieldInput
            label={t`Role`}
            defaultValue={formData.roleId ?? undefined}
            options={roleOptions}
            onChange={(value) => handleFieldChange({ roleId: value })}
            readonly={actionOptions.readonly}
          />
        )}
        {formData.recipientType === 'RECORD_OWNER' && (
          <FormTextFieldInput
            label={t`Owner`}
            hint={t`Pick the owner field of the record that triggered the workflow.`}
            placeholder={t`Select the owner field`}
            defaultValue={formData.recordOwnerWorkspaceMemberId ?? ''}
            onChange={(value) =>
              handleFieldChange({ recordOwnerWorkspaceMemberId: value })
            }
            readonly={actionOptions.readonly}
            VariablePicker={WorkflowVariablePicker}
          />
        )}
        <FormTextFieldInput
          label={t`Title`}
          placeholder={t`Enter notification title`}
          defaultValue={formData.title}
          onChange={(value) => handleFieldChange({ title: value })}
          readonly={actionOptions.readonly}
          VariablePicker={WorkflowVariablePicker}
        />
        <FormTextFieldInput
          label={t`Message`}
          placeholder={t`Enter notification message`}
          multiline
          defaultValue={formData.body ?? ''}
          onChange={(value) => handleFieldChange({ body: value })}
          readonly={actionOptions.readonly}
          VariablePicker={WorkflowVariablePicker}
        />
        <FormTextFieldInput
          label={t`Link`}
          hint={t`An in-app path such as /object/person/... or a full URL.`}
          placeholder={t`Enter link`}
          defaultValue={formData.link ?? ''}
          onChange={(value) => handleFieldChange({ link: value })}
          readonly={actionOptions.readonly}
          VariablePicker={WorkflowVariablePicker}
        />
        <FormBooleanFieldToggleInput
          label={t`Also send email`}
          description={t`Email each recipient a copy of the notification`}
          value={formData.shouldSendEmail ?? false}
          onChange={(value) => handleFieldChange({ shouldSendEmail: value })}
          disabled={actionOptions.readonly}
        />
      </WorkflowStepBody>
      {!actionOptions.readonly && <WorkflowStepFooter stepId={action.id} />}
    </>
  );
};
