import {
  getSystemViewFieldGroupUniversalIdentifier,
  getSystemViewUniversalIdentifier,
  SYSTEM_VIEW_KEYS,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { shouldPlaceFieldInRecordPageGeneralGroup } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/should-place-field-in-record-page-general-group.util';
import { RECORD_PAGE_VIEW_FIELD_GROUP_NAMES } from 'src/engine/metadata-modules/view-field-group/constants/record-page-view-field-group-names.constant';

export type RecordPageViewFieldMoveToGeneral = {
  id: string;
  viewFieldGroupId: string;
  position: number;
};

type ActiveFlatEntity = {
  isActive: boolean;
  deletedAt: string | null;
};

const isActiveFlatEntity = <TFlatEntity extends ActiveFlatEntity>(
  flatEntity: TFlatEntity | undefined,
): flatEntity is TFlatEntity =>
  isDefined(flatEntity) && flatEntity.isActive && !isDefined(flatEntity.deletedAt);

// Only engine-created view fields still sitting in System are moved: a user
// move of an engine-created view field is recorded in its overrides, so a
// viewFieldGroupId override means the user chose the group.
export const computeAppRecordPageViewFieldMovesToGeneral = ({
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
  flatViewMaps,
  flatViewFieldMaps,
  flatViewFieldGroupMaps,
}: Pick<
  AllFlatEntityMaps,
  | 'flatObjectMetadataMaps'
  | 'flatFieldMetadataMaps'
  | 'flatViewMaps'
  | 'flatViewFieldMaps'
  | 'flatViewFieldGroupMaps'
>): RecordPageViewFieldMoveToGeneral[] => {
  const moves: RecordPageViewFieldMoveToGeneral[] = [];

  for (const flatObjectMetadata of Object.values(
    flatObjectMetadataMaps.byUniversalIdentifier,
  ).filter(isDefined)) {
    const objectMetadataApplicationUniversalIdentifier =
      flatObjectMetadata.applicationUniversalIdentifier;

    const recordPageViewUniversalIdentifier = getSystemViewUniversalIdentifier({
      objectMetadataApplicationUniversalIdentifier,
      objectUniversalIdentifier: flatObjectMetadata.universalIdentifier,
      viewKey: SYSTEM_VIEW_KEYS.FIELDS_WIDGET,
    });

    const recordPageFlatView =
      flatViewMaps.byUniversalIdentifier[recordPageViewUniversalIdentifier];

    if (!isActiveFlatEntity(recordPageFlatView)) {
      continue;
    }

    const [generalFlatViewFieldGroup, systemFlatViewFieldGroup] = [
      RECORD_PAGE_VIEW_FIELD_GROUP_NAMES.GENERAL,
      RECORD_PAGE_VIEW_FIELD_GROUP_NAMES.SYSTEM,
    ].map(
      (name) =>
        flatViewFieldGroupMaps.byUniversalIdentifier[
          getSystemViewFieldGroupUniversalIdentifier({
            objectMetadataApplicationUniversalIdentifier,
            viewUniversalIdentifier: recordPageViewUniversalIdentifier,
            name,
          })
        ],
    );

    if (
      !isActiveFlatEntity(generalFlatViewFieldGroup) ||
      !isActiveFlatEntity(systemFlatViewFieldGroup)
    ) {
      continue;
    }

    const recordPageFlatViewFields =
      recordPageFlatView.viewFieldUniversalIdentifiers
        .map(
          (viewFieldUniversalIdentifier) =>
            flatViewFieldMaps.byUniversalIdentifier[
              viewFieldUniversalIdentifier
            ],
        )
        .filter(isActiveFlatEntity);

    const flatViewFieldsToMove = recordPageFlatViewFields
      .filter((flatViewField) => {
        if (
          flatViewField.isSystemSideEffect !== true ||
          flatViewField.viewFieldGroupUniversalIdentifier !==
            systemFlatViewFieldGroup.universalIdentifier ||
          Object.prototype.hasOwnProperty.call(
            flatViewField.overrides ?? {},
            'viewFieldGroupId',
          )
        ) {
          return false;
        }

        const flatFieldMetadata =
          flatFieldMetadataMaps.byUniversalIdentifier[
            flatViewField.fieldMetadataUniversalIdentifier
          ];

        return (
          isDefined(flatFieldMetadata) &&
          shouldPlaceFieldInRecordPageGeneralGroup(flatFieldMetadata)
        );
      })
      .sort((first, second) => first.position - second.position);

    let nextGeneralPosition =
      recordPageFlatViewFields
        .filter(
          (flatViewField) =>
            flatViewField.viewFieldGroupUniversalIdentifier ===
            generalFlatViewFieldGroup.universalIdentifier,
        )
        .reduce(
          (maxPosition, flatViewField) =>
            Math.max(maxPosition, flatViewField.position),
          -1,
        ) + 1;

    for (const flatViewField of flatViewFieldsToMove) {
      moves.push({
        id: flatViewField.id,
        viewFieldGroupId: generalFlatViewFieldGroup.id,
        position: nextGeneralPosition,
      });
      nextGeneralPosition += 1;
    }
  }

  return moves;
};
