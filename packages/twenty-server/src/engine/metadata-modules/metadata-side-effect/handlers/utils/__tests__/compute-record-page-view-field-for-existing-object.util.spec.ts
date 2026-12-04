import {
  getSystemViewFieldGroupUniversalIdentifier,
  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/application';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { computeRecordPageViewFieldForExistingObject } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/compute-record-page-view-field-for-existing-object.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';

const APP_UNIVERSAL_IDENTIFIER = 'a1a2a3a4-a5a6-4000-8000-000000000001';
const RECORD_PAGE_VIEW_UNIVERSAL_IDENTIFIER = 'record-page-view-uid';

const GENERAL_GROUP_UNIVERSAL_IDENTIFIER =
  getSystemViewFieldGroupUniversalIdentifier({
    objectMetadataApplicationUniversalIdentifier:
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    viewUniversalIdentifier: RECORD_PAGE_VIEW_UNIVERSAL_IDENTIFIER,
    name: 'General',
  });

const SYSTEM_GROUP_UNIVERSAL_IDENTIFIER =
  getSystemViewFieldGroupUniversalIdentifier({
    objectMetadataApplicationUniversalIdentifier:
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    viewUniversalIdentifier: RECORD_PAGE_VIEW_UNIVERSAL_IDENTIFIER,
    name: 'System',
  });

const buildFlatEntityMaps = (entities: Record<string, object>) =>
  ({
    byUniversalIdentifier: entities,
    universalIdentifierById: {},
    universalIdentifiersByApplicationId: {},
  }) as never;

const buildFlatMaps = ({
  hasGeneralGroup = true,
}: { hasGeneralGroup?: boolean } = {}): Pick<
  AllFlatEntityMaps,
  | 'flatViewMaps'
  | 'flatViewFieldMaps'
  | 'flatViewFieldGroupMaps'
  | 'flatPageLayoutWidgetMaps'
> => {
  const groups = [
    ...(hasGeneralGroup
      ? [
          {
            universalIdentifier: GENERAL_GROUP_UNIVERSAL_IDENTIFIER,
            position: 0,
            isActive: true,
            deletedAt: null,
          },
        ]
      : []),
    {
      universalIdentifier: SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
      position: 1,
      isActive: true,
      deletedAt: null,
    },
  ];

  const viewFields = [
    {
      universalIdentifier: 'general-view-field-uid',
      viewFieldGroupUniversalIdentifier: GENERAL_GROUP_UNIVERSAL_IDENTIFIER,
      position: 4,
      isActive: true,
      deletedAt: null,
    },
    {
      universalIdentifier: 'system-view-field-uid',
      viewFieldGroupUniversalIdentifier: SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
      position: 9,
      isActive: true,
      deletedAt: null,
    },
  ];

  return {
    flatViewMaps: buildFlatEntityMaps({
      [RECORD_PAGE_VIEW_UNIVERSAL_IDENTIFIER]: {
        universalIdentifier: RECORD_PAGE_VIEW_UNIVERSAL_IDENTIFIER,
        isSystemSideEffect: true,
        deletedAt: null,
        viewFieldGroupUniversalIdentifiers: groups.map(
          (group) => group.universalIdentifier,
        ),
        viewFieldUniversalIdentifiers: viewFields.map(
          (viewField) => viewField.universalIdentifier,
        ),
      },
    }),
    flatViewFieldMaps: buildFlatEntityMaps(
      Object.fromEntries(
        viewFields.map((viewField) => [
          viewField.universalIdentifier,
          viewField,
        ]),
      ),
    ),
    flatViewFieldGroupMaps: buildFlatEntityMaps(
      Object.fromEntries(
        groups.map((group) => [group.universalIdentifier, group]),
      ),
    ),
    flatPageLayoutWidgetMaps: buildFlatEntityMaps({
      'fields-widget-uid': {
        universalIdentifier: 'fields-widget-uid',
        isActive: true,
        deletedAt: null,
        universalConfiguration: {
          configurationType: WidgetConfigurationType.FIELDS,
          viewUniversalIdentifier: RECORD_PAGE_VIEW_UNIVERSAL_IDENTIFIER,
          newFieldDefaultVisibility: true,
        },
      },
    }),
  };
};

const buildField = (
  overrides: Partial<UniversalFlatFieldMetadata>,
): UniversalFlatFieldMetadata =>
  ({
    universalIdentifier: 'field-uid',
    objectMetadataUniversalIdentifier: 'object-uid',
    applicationUniversalIdentifier: APP_UNIVERSAL_IDENTIFIER,
    name: 'leadStatus',
    isSystem: false,
    ...overrides,
  }) as UniversalFlatFieldMetadata;

describe('computeRecordPageViewFieldForExistingObject', () => {
  it('should place a new app field at the end of the General group', () => {
    const result = computeRecordPageViewFieldForExistingObject({
      sourceFlatFieldMetadata: buildField({}),
      objectMetadataApplicationUniversalIdentifier:
        TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
      recordPageViewUniversalIdentifier: RECORD_PAGE_VIEW_UNIVERSAL_IDENTIFIER,
      ...buildFlatMaps(),
    });

    expect(result?.viewFieldGroupUniversalIdentifier).toBe(
      GENERAL_GROUP_UNIVERSAL_IDENTIFIER,
    );
    expect(result?.position).toBe(5);
  });

  it('should keep a system field in the System group', () => {
    const result = computeRecordPageViewFieldForExistingObject({
      sourceFlatFieldMetadata: buildField({
        name: 'createdAt',
        isSystem: true,
      }),
      objectMetadataApplicationUniversalIdentifier:
        TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
      recordPageViewUniversalIdentifier: RECORD_PAGE_VIEW_UNIVERSAL_IDENTIFIER,
      ...buildFlatMaps(),
    });

    expect(result?.viewFieldGroupUniversalIdentifier).toBe(
      SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
    );
    expect(result?.position).toBe(10);
  });

  it('should keep a standard application field in the last group', () => {
    const result = computeRecordPageViewFieldForExistingObject({
      sourceFlatFieldMetadata: buildField({
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
      }),
      objectMetadataApplicationUniversalIdentifier:
        TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
      recordPageViewUniversalIdentifier: RECORD_PAGE_VIEW_UNIVERSAL_IDENTIFIER,
      ...buildFlatMaps(),
    });

    expect(result?.viewFieldGroupUniversalIdentifier).toBe(
      SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
    );
  });

  it('should fall back to the last group when the view has no General group', () => {
    const result = computeRecordPageViewFieldForExistingObject({
      sourceFlatFieldMetadata: buildField({}),
      objectMetadataApplicationUniversalIdentifier:
        TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
      recordPageViewUniversalIdentifier: RECORD_PAGE_VIEW_UNIVERSAL_IDENTIFIER,
      ...buildFlatMaps({ hasGeneralGroup: false }),
    });

    expect(result?.viewFieldGroupUniversalIdentifier).toBe(
      SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
    );
  });
});
