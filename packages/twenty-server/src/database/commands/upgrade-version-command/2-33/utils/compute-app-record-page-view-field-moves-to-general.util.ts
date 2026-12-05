import {
  getSystemViewFieldGroupUniversalIdentifier,
  getSystemViewUniversalIdentifier,
  SYSTEM_VIEW_KEYS,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findRecordPageAppFieldViewFieldGroup } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/find-record-page-app-field-view-field-group.util';
import { shouldPlaceFieldInRecordPageGeneralGroup } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/should-place-field-in-record-page-general-group.util';
import { type ViewFieldOverrides } from 'src/engine/metadata-modules/view-field/entities/view-field.entity';
import { RECORD_PAGE_VIEW_FIELD_GROUP_NAMES } from 'src/engine/metadata-modules/view-field-group/constants/record-page-view-field-group-names.constant';

// The target is General, or the first non-System group on record pages
// without one (Opportunity: Deal).
export type RecordPageViewFieldMoveToGeneral = {
  id: string;
  viewFieldGroupId: string;
  position: number;
  overrides: ViewFieldOverrides | null;
};

type ActiveFlatEntity = {
  isActive: boolean;
  deletedAt: string | null;
};

const isActiveFlatEntity = <TFlatEntity extends ActiveFlatEntity>(
  flatEntity: TFlatEntity | undefined,
): flatEntity is TFlatEntity =>
  isDefined(flatEntity) && flatEntity.isActive && !isDefined(flatEntity.deletedAt);

// The API serves overrides spread over the base, so a position override set
// while the field sat in System would win over its new position in the target
// group.
const removePositionOverride = (
  overrides: ViewFieldOverrides | null,
): ViewFieldOverrides | null => {
  if (!isDefined(overrides)) {
    return null;
  }

  const { position: _position, ...remainingOverrides } = overrides;

  return Object.keys(remainingOverrides).length > 0
    ? remainingOverrides
    : null;
};

const getEffectivePosition = ({
  position,
  overrides,
}: {
  position: number;
  overrides: ViewFieldOverrides | null;
}): number => overrides?.position ?? position;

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

    const systemFlatViewFieldGroup =
      flatViewFieldGroupMaps.byUniversalIdentifier[
        getSystemViewFieldGroupUniversalIdentifier({
          objectMetadataApplicationUniversalIdentifier,
          viewUniversalIdentifier: recordPageViewUniversalIdentifier,
          name: RECORD_PAGE_VIEW_FIELD_GROUP_NAMES.SYSTEM,
        })
      ];

    if (!isActiveFlatEntity(systemFlatViewFieldGroup)) {
      continue;
    }

    const targetFlatViewFieldGroup = findRecordPageAppFieldViewFieldGroup({
      activeFlatViewFieldGroups:
        recordPageFlatView.viewFieldGroupUniversalIdentifiers
          .map(
            (viewFieldGroupUniversalIdentifier) =>
              flatViewFieldGroupMaps.byUniversalIdentifier[
                viewFieldGroupUniversalIdentifier
              ],
          )
          .filter(isActiveFlatEntity),
      objectMetadataApplicationUniversalIdentifier,
      recordPageViewUniversalIdentifier,
    });

    if (!isDefined(targetFlatViewFieldGroup)) {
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
      .sort(
        (first, second) =>
          getEffectivePosition(first) - getEffectivePosition(second),
      );

    let nextTargetPosition =
      recordPageFlatViewFields
        .filter(
          (flatViewField) =>
            flatViewField.viewFieldGroupUniversalIdentifier ===
            targetFlatViewFieldGroup.universalIdentifier,
        )
        .reduce(
          (maxPosition, flatViewField) =>
            Math.max(maxPosition, getEffectivePosition(flatViewField)),
          -1,
        ) + 1;

    for (const flatViewField of flatViewFieldsToMove) {
      moves.push({
        id: flatViewField.id,
        viewFieldGroupId: targetFlatViewFieldGroup.id,
        position: nextTargetPosition,
        overrides: removePositionOverride(flatViewField.overrides),
      });
      nextTargetPosition += 1;
    }
  }

  return moves;
};
