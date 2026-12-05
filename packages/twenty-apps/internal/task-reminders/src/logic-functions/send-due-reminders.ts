import { CoreApiClient } from 'twenty-client-sdk/core';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { defineLogicFunction } from 'twenty-sdk/define';

import { DUE_REMINDERS_CRON_PATTERN } from 'src/constants/reminder-delivery';
import { SEND_DUE_REMINDERS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { readDeliverySettings } from 'src/utils/delivery-settings';
import {
  createEmailingDomainSender,
  fetchWorkspaceBaseUrl,
} from 'src/utils/email-sender';
import { runDueReminders } from 'src/utils/run-due-reminders';
import { computeDeadlineAt } from 'src/utils/time-budget';

const TIMEOUT_SECONDS = 240;

const handler = async (): Promise<object> => {
  const deadlineAt = computeDeadlineAt({ timeoutSeconds: TIMEOUT_SECONDS });
  const settings = readDeliverySettings((name) => process.env[name]);

  if (!settings.fromAddress) {
    return { skipped: 'REMINDER_FROM_ADDRESS is not set' };
  }

  const metadataClient = new MetadataApiClient();
  const sendEmail = await createEmailingDomainSender({
    client: metadataClient,
    fromAddress: settings.fromAddress,
    deadlineAt,
  });

  return runDueReminders({
    client: new CoreApiClient(),
    sendEmail,
    baseUrl: await fetchWorkspaceBaseUrl({
      client: metadataClient,
      deadlineAt,
    }),
    defaultTimeZone: settings.defaultTimeZone,
    now: new Date(),
    deadlineAt,
  });
};

export default defineLogicFunction({
  universalIdentifier: SEND_DUE_REMINDERS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'send-due-reminders',
  description:
    'Every 5 minutes, emails the assignee of each open task whose reminder time has come, once per task.',
  timeoutSeconds: TIMEOUT_SECONDS,
  cronTriggerSettings: {
    pattern: DUE_REMINDERS_CRON_PATTERN,
  },
  handler,
});
