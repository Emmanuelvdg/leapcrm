import { defineLogicFunction } from 'twenty-sdk/define';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { HOURLY_FOLLOW_UP_REFRESH_CRON_PATTERN } from 'src/constants/follow-up-settings';
import { HOURLY_FOLLOW_UP_REFRESH_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { runHourlyFollowUpRefresh } from 'src/utils/run-follow-up-refresh';

const handler = async (): Promise<object> =>
  runHourlyFollowUpRefresh({ client: new CoreApiClient(), now: new Date() });

export default defineLogicFunction({
  universalIdentifier:
    HOURLY_FOLLOW_UP_REFRESH_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'refresh-follow-up-hourly',
  description:
    'Every hour, recounts people and companies whose next task just became overdue and updates Not contacted.',
  timeoutSeconds: 300,
  cronTriggerSettings: {
    pattern: HOURLY_FOLLOW_UP_REFRESH_CRON_PATTERN,
  },
  handler,
});
