import { Command } from 'nest-commander';
import { FeatureFlagKey } from 'twenty-shared/types';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';

// Kept separate from DEFAULT_FEATURE_FLAGS so later edits to the defaults
// never change what this already-applied command did.
const CLICKSY_FEATURE_FLAGS = [
  FeatureFlagKey.IS_EMAIL_GROUP_ENABLED,
  FeatureFlagKey.IS_PROSPECTING_ENABLED,
  FeatureFlagKey.IS_ICP_ANALYSIS_ENABLED,
  FeatureFlagKey.IS_CALENDAR_WEEK_VIEW_ENABLED,
  FeatureFlagKey.IS_LIST_VIEW_ENABLED,
  FeatureFlagKey.IS_NATIVE_CALL_RECORDING_TABS_ENABLED,
];

@RegisteredWorkspaceCommand('2.33.0', 1797148776483)
@Command({
  name: 'upgrade:2-33:enable-clicksy-feature-flags',
  description:
    'Enable the clicksy feature flags on workspaces created before they became defaults',
})
export class EnableClicksyFeatureFlagsCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly featureFlagService: FeatureFlagService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const featureFlagKeys = CLICKSY_FEATURE_FLAGS.join(', ');

    if (options.dryRun ?? false) {
      this.logger.log(
        `[DRY RUN] Would enable ${featureFlagKeys} for workspace ${workspaceId}`,
      );

      return;
    }

    await this.featureFlagService.enableFeatureFlags(
      CLICKSY_FEATURE_FLAGS,
      workspaceId,
    );

    this.logger.log(`Enabled ${featureFlagKeys} for workspace ${workspaceId}`);
  }
}
