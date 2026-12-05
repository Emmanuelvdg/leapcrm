import { defineLogicFunction } from 'twenty-sdk/define';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { NIGHTLY_FOLLOW_UP_RECOMPUTE_CRON_PATTERN } from 'src/constants/follow-up-settings';
import { NIGHTLY_FOLLOW_UP_RECOMPUTE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { runFullFollowUpRecompute } from 'src/utils/run-follow-up-refresh';

const handler = async (): Promise<object> =>
  runFullFollowUpRecompute({ client: new CoreApiClient(), now: new Date() });

// Catches what the event listeners missed (failed jobs, destroyed tasks whose
// targets are gone) by recounting every linked person and company.
export default defineLogicFunction({
  universalIdentifier:
    NIGHTLY_FOLLOW_UP_RECOMPUTE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'recompute-follow-up-nightly',
  description:
    'Once a day, recounts open and overdue tasks on every person and company and refreshes first response and Not contacted.',
  timeoutSeconds: 300,
  cronTriggerSettings: {
    pattern: NIGHTLY_FOLLOW_UP_RECOMPUTE_CRON_PATTERN,
  },
  handler,
});
