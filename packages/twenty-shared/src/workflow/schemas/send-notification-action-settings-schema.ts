import { z } from 'zod';
import { baseWorkflowActionSettingsSchema } from './base-workflow-action-settings-schema';

export const workflowSendNotificationRecipientTypeSchema = z.enum([
  'MEMBER',
  'ROLE',
  'RECORD_OWNER',
]);

export const workflowSendNotificationActionSettingsSchema =
  baseWorkflowActionSettingsSchema.extend({
    input: z.object({
      recipientType: workflowSendNotificationRecipientTypeSchema,
      workspaceMemberIds: z.array(z.string()).optional(),
      roleId: z.string().nullable().optional(),
      recordOwnerWorkspaceMemberId: z
        .string()
        .nullable()
        .optional()
        .describe(
          'A workflow variable resolving to the owner field (a workspace member id) of the triggering record',
        ),
      title: z.string(),
      body: z.string().optional(),
      link: z.string().optional(),
      shouldSendEmail: z.boolean().optional(),
    }),
  });
