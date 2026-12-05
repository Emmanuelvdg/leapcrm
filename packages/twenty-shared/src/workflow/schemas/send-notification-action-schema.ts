import { z } from 'zod';
import { baseWorkflowActionSchema } from './base-workflow-action-schema';
import { workflowSendNotificationActionSettingsSchema } from './send-notification-action-settings-schema';

export const workflowSendNotificationActionSchema =
  baseWorkflowActionSchema.extend({
    type: z.literal('SEND_NOTIFICATION'),
    settings: workflowSendNotificationActionSettingsSchema,
  });
