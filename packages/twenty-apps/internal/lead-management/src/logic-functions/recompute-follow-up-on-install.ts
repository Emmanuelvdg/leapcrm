import { definePostInstallLogicFunction } from 'twenty-sdk/define';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { FOLLOW_UP_POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { runFullFollowUpRecompute } from 'src/utils/run-follow-up-refresh';

const handler = async (): Promise<object> =>
  runFullFollowUpRecompute({ client: new CoreApiClient(), now: new Date() });

// Also runs on upgrade so workspaces on an earlier version get their task
// counts filled in; it only writes values that changed.
export default definePostInstallLogicFunction({
  universalIdentifier:
    FOLLOW_UP_POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'recompute-follow-up-on-install',
  description:
    'Fills in task counts, first response and Not contacted for existing people and companies right after installation.',
  timeoutSeconds: 300,
  shouldRunOnVersionUpgrade: true,
  handler,
});
