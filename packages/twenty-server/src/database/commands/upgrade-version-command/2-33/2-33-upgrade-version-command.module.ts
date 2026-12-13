import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { BackfillActivityTargetsJunctionTargetCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1787123540000-backfill-activity-targets-junction-target.command';
import { MigrateCommandMenuItemLabelsToPlaceholdersCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1787127900000-migrate-command-menu-item-labels-to-placeholders.command';
import { SyncConversationStandardObjectsCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1789100000000-sync-conversation-standard-objects.command';
import { AddPersonConversationsTabCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1789782287414-add-person-conversations-tab.command';
import { BackfillStandardPermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1792286576249-backfill-standard-permission-flags.command';
import { SyncProspectingStandardObjectsCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1792290000000-sync-prospecting-standard-objects.command';
import { AddProspectingRecordPagesAndActionsCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1792488900000-add-prospecting-record-pages-and-actions.command';
import { BackfillIcpAnalysisPermissionFlagCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1794106415335-backfill-icp-analysis-permission-flag.command';
import { AddOpportunityLostStageAndReasonCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1794106645494-add-opportunity-lost-stage-and-reason.command';
import { SyncIcpAnalysisStandardMetadataCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1794128904820-sync-icp-analysis-standard-metadata.command';
import { AddIcpModelRecordPageCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1794197120125-add-icp-model-record-page.command';
import { AddIcpScoreViewsCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1794356536659-add-icp-score-views.command';
import { RebrandHelperAgentCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1794883064835-rebrand-helper-agent.command';
import { AddInAppCallRecordingCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1795145009176-add-in-app-call-recording.command';
import { AddCallRecordingSummaryTabCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1795318633924-add-call-recording-summary-tab.command';
import { RebrandToYourJugaadCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1795397164952-rebrand-to-your-jugaad.command';
import { RebrandToClicksyCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1795908616270-rebrand-to-clicksy.command';
import { MoveAppRecordPageFieldsToGeneralCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1796373061302-move-app-record-page-fields-to-general.command';
import { EnableClicksyFeatureFlagsCommand } from 'src/database/commands/upgrade-version-command/2-33/2-33-workspace-command-1797148776483-enable-clicksy-feature-flags.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { FieldMetadataEntity } from 'src/engine/metadata-modules/field-metadata/field-metadata.entity';
import { ViewFieldEntity } from 'src/engine/metadata-modules/view-field/entities/view-field.entity';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationRunnerModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/workspace-migration-runner.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([FieldMetadataEntity, ViewFieldEntity]),
    ApplicationModule,
    FeatureFlagModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationRunnerModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    BackfillActivityTargetsJunctionTargetCommand,
    MigrateCommandMenuItemLabelsToPlaceholdersCommand,
    SyncConversationStandardObjectsCommand,
    AddPersonConversationsTabCommand,
    BackfillStandardPermissionFlagsCommand,
    SyncProspectingStandardObjectsCommand,
    AddProspectingRecordPagesAndActionsCommand,
    BackfillIcpAnalysisPermissionFlagCommand,
    AddOpportunityLostStageAndReasonCommand,
    SyncIcpAnalysisStandardMetadataCommand,
    AddIcpModelRecordPageCommand,
    AddIcpScoreViewsCommand,
    RebrandHelperAgentCommand,
    AddInAppCallRecordingCommand,
    AddCallRecordingSummaryTabCommand,
    RebrandToYourJugaadCommand,
    RebrandToClicksyCommand,
    MoveAppRecordPageFieldsToGeneralCommand,
    EnableClicksyFeatureFlagsCommand,
  ],
})
export class V2_33_UpgradeVersionCommandModule {}
