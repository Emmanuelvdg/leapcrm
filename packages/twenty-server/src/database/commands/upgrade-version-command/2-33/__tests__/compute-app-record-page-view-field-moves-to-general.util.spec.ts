import {
  getSystemViewFieldGroupUniversalIdentifier,
  getSystemViewUniversalIdentifier,
  SYSTEM_VIEW_KEYS,
  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/application';

import { computeAppRecordPageViewFieldMovesToGeneral } from 'src/database/commands/upgrade-version-command/2-33/utils/compute-app-record-page-view-field-moves-to-general.util';

const APP_UNIVERSAL_IDENTIFIER = 'a1a2a3a4-a5a6-4000-8000-000000000001';
const OBJECT_UNIVERSAL_IDENTIFIER = 'person-object-uid';

const RECORD_PAGE_VIEW_UNIVERSAL_IDENTIFIER = getSystemViewUniversalIdentifier({
  objectMetadataApplicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: OBJECT_UNIVERSAL_IDENTIFIER,
  viewKey: SYSTEM_VIEW_KEYS.FIELDS_WIDGET,
});

const getGroupUniversalIdentifier = (name: string) =>
  getSystemViewFieldGroupUniversalIdentifier({
    objectMetadataApplicationUniversalIdentifier:
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    viewUniversalIdentifier: RECORD_PAGE_VIEW_UNIVERSAL_IDENTIFIER,
    name,
  });

const GENERAL_GROUP_UNIVERSAL_IDENTIFIER =
  getGroupUniversalIdentifier('General');
const SYSTEM_GROUP_UNIVERSAL_IDENTIFIER = getGroupUniversalIdentifier('System');

const buildFlatEntityMaps = (entities: { universalIdentifier: string }[]) =>
  ({
    byUniversalIdentifier: Object.fromEntries(
      entities.map((entity) => [entity.universalIdentifier, entity]),
    ),
    universalIdentifierById: {},
    universalIdentifiersByApplicationId: {},
  }) as never;

type ViewFieldFixture = {
  universalIdentifier: string;
  fieldMetadataUniversalIdentifier: string;
  viewFieldGroupUniversalIdentifier: string;
  position: number;
  isSystemSideEffect?: boolean;
  overrides?: Record<string, unknown> | null;
};

const buildFlatMaps = (viewFields: ViewFieldFixture[]) => {
  const fields = [
    {
      universalIdentifier: 'lead-status-field-uid',
      applicationUniversalIdentifier: APP_UNIVERSAL_IDENTIFIER,
      isSystem: false,
    },
    {
      universalIdentifier: 'lead-owner-field-uid',
      applicationUniversalIdentifier: APP_UNIVERSAL_IDENTIFIER,
      isSystem: false,
    },
    {
      universalIdentifier: 'created-at-field-uid',
      applicationUniversalIdentifier:
        TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
      isSystem: true,
    },
    {
      universalIdentifier: 'standard-field-uid',
      applicationUniversalIdentifier:
        TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
      isSystem: false,
    },
  ];

  const groups = [
    {
      id: 'general-group-id',
      universalIdentifier: GENERAL_GROUP_UNIVERSAL_IDENTIFIER,
      isActive: true,
      deletedAt: null,
    },
    {
      id: 'system-group-id',
      universalIdentifier: SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
      isActive: true,
      deletedAt: null,
    },
  ];

  return {
    flatObjectMetadataMaps: buildFlatEntityMaps([
      {
        universalIdentifier: OBJECT_UNIVERSAL_IDENTIFIER,
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
      } as { universalIdentifier: string },
    ]),
    flatFieldMetadataMaps: buildFlatEntityMaps(fields),
    flatViewMaps: buildFlatEntityMaps([
      {
        universalIdentifier: RECORD_PAGE_VIEW_UNIVERSAL_IDENTIFIER,
        isActive: true,
        deletedAt: null,
        viewFieldUniversalIdentifiers: viewFields.map(
          (viewField) => viewField.universalIdentifier,
        ),
      } as { universalIdentifier: string },
    ]),
    flatViewFieldMaps: buildFlatEntityMaps(
      viewFields.map((viewField) => ({
        id: `${viewField.universalIdentifier}-id`,
        isActive: true,
        deletedAt: null,
        isSystemSideEffect: true,
        overrides: null,
        ...viewField,
      })),
    ),
    flatViewFieldGroupMaps: buildFlatEntityMaps(groups),
  };
};

describe('computeAppRecordPageViewFieldMovesToGeneral', () => {
  it('should move engine-placed app fields from System to the end of General', () => {
    const moves = computeAppRecordPageViewFieldMovesToGeneral(
      buildFlatMaps([
        {
          universalIdentifier: 'standard-view-field',
          fieldMetadataUniversalIdentifier: 'standard-field-uid',
          viewFieldGroupUniversalIdentifier: GENERAL_GROUP_UNIVERSAL_IDENTIFIER,
          position: 3,
        },
        {
          universalIdentifier: 'lead-owner-view-field',
          fieldMetadataUniversalIdentifier: 'lead-owner-field-uid',
          viewFieldGroupUniversalIdentifier: SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
          position: 8,
        },
        {
          universalIdentifier: 'lead-status-view-field',
          fieldMetadataUniversalIdentifier: 'lead-status-field-uid',
          viewFieldGroupUniversalIdentifier: SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
          position: 7,
        },
      ]),
    );

    expect(moves).toEqual([
      {
        id: 'lead-status-view-field-id',
        viewFieldGroupId: 'general-group-id',
        position: 4,
      },
      {
        id: 'lead-owner-view-field-id',
        viewFieldGroupId: 'general-group-id',
        position: 5,
      },
    ]);
  });

  it('should leave system fields, standard fields, user-moved fields and app-authored view fields in System', () => {
    const moves = computeAppRecordPageViewFieldMovesToGeneral(
      buildFlatMaps([
        {
          universalIdentifier: 'created-at-view-field',
          fieldMetadataUniversalIdentifier: 'created-at-field-uid',
          viewFieldGroupUniversalIdentifier: SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
          position: 0,
        },
        {
          universalIdentifier: 'standard-view-field',
          fieldMetadataUniversalIdentifier: 'standard-field-uid',
          viewFieldGroupUniversalIdentifier: SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
          position: 1,
        },
        {
          universalIdentifier: 'lead-status-view-field',
          fieldMetadataUniversalIdentifier: 'lead-status-field-uid',
          viewFieldGroupUniversalIdentifier: SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
          position: 2,
          overrides: { viewFieldGroupId: 'system-group-id' },
        },
        {
          universalIdentifier: 'lead-owner-view-field',
          fieldMetadataUniversalIdentifier: 'lead-owner-field-uid',
          viewFieldGroupUniversalIdentifier: SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
          position: 3,
          isSystemSideEffect: false,
        },
      ]),
    );

    expect(moves).toEqual([]);
  });
});
