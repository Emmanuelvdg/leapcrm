import { CoreApiClient } from 'twenty-client-sdk/core';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { defineLogicFunction } from 'twenty-sdk/define';

import { DAILY_DIGEST_CRON_PATTERN } from 'src/constants/reminder-delivery';
import { SEND_DAILY_DIGEST_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { appKeyValueStore } from 'src/utils/app-key-value-store';
import { readDeliverySettings } from 'src/utils/delivery-settings';
import {
  createEmailingDomainSender,
  fetchWorkspaceBaseUrl,
} from 'src/utils/email-sender';
import { runDailyDigest } from 'src/utils/run-daily-digest';
import { computeDeadlineAt } from 'src/utils/time-budget';

const TIMEOUT_SECONDS = 300;

const handler = async (): Promise<object> => {
  const deadlineAt = computeDeadlineAt({ timeoutSeconds: TIMEOUT_SECONDS });
  const settings = readDeliverySettings((name) => process.env[name]);
  const fromAddress = settings.fromAddress;

  if (!fromAddress) {
    return { skipped: 'REMINDER_FROM_ADDRESS is not set' };
  }

  const metadataClient = new MetadataApiClient();

  return runDailyDigest({
    client: new CoreApiClient(),
    store: appKeyValueStore,
    getSendEmail: () =>
      createEmailingDomainSender({
        client: metadataClient,
        fromAddress,
        deadlineAt,
      }),
    baseUrl: await fetchWorkspaceBaseUrl({
      client: metadataClient,
      deadlineAt,
    }),
    digestHour: settings.digestHour,
    defaultTimeZone: settings.defaultTimeZone,
    now: new Date(),
    deadlineAt,
  });
};

export default defineLogicFunction({
  universalIdentifier: SEND_DAILY_DIGEST_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'send-daily-digest',
  description:
    'Every hour, emails each rep whose digest hour it is in their time zone a list of their tasks due today and overdue, once a day, unless they opted out.',
  timeoutSeconds: TIMEOUT_SECONDS,
  cronTriggerSettings: {
    pattern: DAILY_DIGEST_CRON_PATTERN,
  },
  handler,
});
