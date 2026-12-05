import { definePostInstallLogicFunction } from 'twenty-sdk/define';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { FOLLOW_UP_POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { runFullFollowUpRecompute } from 'src/utils/run-follow-up-refresh';
import { computeDeadlineAt } from 'src/utils/time-budget';

const TIMEOUT_SECONDS = 300;

const handler = async (): Promise<object> =>
  runFullFollowUpRecompute({
    client: new CoreApiClient(),
    now: new Date(),
    deadlineAt: computeDeadlineAt({ timeoutSeconds: TIMEOUT_SECONDS }),
  });

// Also runs on upgrade so workspaces on an earlier version get their task
// counts filled in; it only writes values that changed.
export default definePostInstallLogicFunction({
  universalIdentifier:
    FOLLOW_UP_POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'recompute-follow-up-on-install',
  description:
    'Fills in task counts and Not contacted for existing people and companies right after installation.',
  timeoutSeconds: TIMEOUT_SECONDS,
  shouldRunOnVersionUpgrade: true,
  handler,
});
