import { InjectRepository } from '@nestjs/typeorm';

import { Command } from 'nest-commander';
import { Repository } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { computeAppRecordPageViewFieldMovesToGeneral } from 'src/database/commands/upgrade-version-command/2-33/utils/compute-app-record-page-view-field-moves-to-general.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { getMetadataRelatedMetadataNames } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-related-metadata-names.util';
import { ViewFieldEntity } from 'src/engine/metadata-modules/view-field/entities/view-field.entity';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationRunnerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/workspace-migration-runner.service';

// A field a user moved out of System and back is indistinguishable from one
// never moved: overrides equal to the base are dropped, so no viewFieldGroupId
// override is left and this command moves it again.
@RegisteredWorkspaceCommand('2.33.0', 1796373061302)
@Command({
  name: 'upgrade:2-33:move-app-record-page-fields-to-general',
  description:
    'Move record-page fields that the engine placed in the System group for app and custom fields into the General group (or the first non-System group when there is none), leaving system fields, standard fields and fields a user moved to another group where they are',
})
export class MoveAppRecordPageFieldsToGeneralCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationRunnerService: WorkspaceMigrationRunnerService,
    // eslint-disable-next-line twenty/prefer-workspace-scoped-repository
    @InjectRepository(ViewFieldEntity)
    private readonly viewFieldRepository: Repository<ViewFieldEntity>,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const isDryRun = options.dryRun ?? false;

    const flatEntityMaps = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
        'flatViewMaps',
        'flatViewFieldMaps',
        'flatViewFieldGroupMaps',
      ],
    );

    const moves = computeAppRecordPageViewFieldMovesToGeneral(flatEntityMaps);

    if (moves.length === 0) {
      this.logger.log(
        `No record-page field to move to General for workspace ${workspaceId}`,
      );

      return;
    }

    this.logger.log(
      `${isDryRun ? '[DRY RUN] Would move' : 'Moving'} ${moves.length} record-page field(s) to General for workspace ${workspaceId}`,
    );

    if (isDryRun) {
      return;
    }

    await this.viewFieldRepository.manager.transaction(
      async (entityManager) => {
        const transactionalViewFieldRepository =
          entityManager.getRepository(ViewFieldEntity);

        for (const { id, viewFieldGroupId, position, overrides } of moves) {
          await transactionalViewFieldRepository.update(
            { id, workspaceId },
            { viewFieldGroupId, position, overrides },
          );
        }
      },
    );

    await this.workspaceMigrationRunnerService.invalidateCache({
      allFlatEntityMapsKeys: [
        ...new Set(
          (
            [
              'viewField',
              ...getMetadataRelatedMetadataNames('viewField'),
            ] as const
          ).map(getMetadataFlatEntityMapsKey),
        ),
      ],
      workspaceId,
    });
  }
}
