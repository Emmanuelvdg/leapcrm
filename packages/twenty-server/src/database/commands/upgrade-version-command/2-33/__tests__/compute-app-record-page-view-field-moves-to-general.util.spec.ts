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
const DEAL_GROUP_UNIVERSAL_IDENTIFIER = getGroupUniversalIdentifier('Deal');
const RELATIONS_GROUP_UNIVERSAL_IDENTIFIER =
  getGroupUniversalIdentifier('Relations');

const GENERAL_AND_SYSTEM_GROUPS = [
  {
    id: 'general-group-id',
    universalIdentifier: GENERAL_GROUP_UNIVERSAL_IDENTIFIER,
    position: 0,
  },
  {
    id: 'system-group-id',
    universalIdentifier: SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
    position: 1,
  },
];

// Opportunity's record page has no General group.
const OPPORTUNITY_LIKE_GROUPS = [
  {
    id: 'relations-group-id',
    universalIdentifier: RELATIONS_GROUP_UNIVERSAL_IDENTIFIER,
    position: 1,
  },
  {
    id: 'system-group-id',
    universalIdentifier: SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
    position: 2,
  },
  {
    id: 'deal-group-id',
    universalIdentifier: DEAL_GROUP_UNIVERSAL_IDENTIFIER,
    position: 0,
  },
];

type ViewFieldGroupFixture = {
  id: string;
  universalIdentifier: string;
  position: number;
};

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

const buildFlatMaps = (
  viewFields: ViewFieldFixture[],
  viewFieldGroups: ViewFieldGroupFixture[] = GENERAL_AND_SYSTEM_GROUPS,
) => {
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

  const groups = viewFieldGroups.map((viewFieldGroup) => ({
    ...viewFieldGroup,
    isActive: true,
    deletedAt: null,
  }));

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
        viewFieldGroupUniversalIdentifiers: groups.map(
          (group) => group.universalIdentifier,
        ),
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
        overrides: null,
      },
      {
        id: 'lead-owner-view-field-id',
        viewFieldGroupId: 'general-group-id',
        position: 5,
        overrides: null,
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

  it('should move app fields to the first non-System group when there is no General group', () => {
    const moves = computeAppRecordPageViewFieldMovesToGeneral(
      buildFlatMaps(
        [
          {
            universalIdentifier: 'amount-view-field',
            fieldMetadataUniversalIdentifier: 'standard-field-uid',
            viewFieldGroupUniversalIdentifier: DEAL_GROUP_UNIVERSAL_IDENTIFIER,
            position: 2,
          },
          {
            universalIdentifier: 'lead-status-view-field',
            fieldMetadataUniversalIdentifier: 'lead-status-field-uid',
            viewFieldGroupUniversalIdentifier:
              SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
            position: 9,
          },
        ],
        OPPORTUNITY_LIKE_GROUPS,
      ),
    );

    expect(moves).toEqual([
      {
        id: 'lead-status-view-field-id',
        viewFieldGroupId: 'deal-group-id',
        position: 3,
        overrides: null,
      },
    ]);
  });

  it('should not move anything when System is the only group', () => {
    const moves = computeAppRecordPageViewFieldMovesToGeneral(
      buildFlatMaps(
        [
          {
            universalIdentifier: 'lead-status-view-field',
            fieldMetadataUniversalIdentifier: 'lead-status-field-uid',
            viewFieldGroupUniversalIdentifier:
              SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
            position: 0,
          },
        ],
        [
          {
            id: 'system-group-id',
            universalIdentifier: SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
            position: 0,
          },
        ],
      ),
    );

    expect(moves).toEqual([]);
  });

  it('should drop a position override set while the field was in System and keep other overrides', () => {
    const moves = computeAppRecordPageViewFieldMovesToGeneral(
      buildFlatMaps([
        {
          universalIdentifier: 'lead-status-view-field',
          fieldMetadataUniversalIdentifier: 'lead-status-field-uid',
          viewFieldGroupUniversalIdentifier: SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
          position: 7,
          overrides: { position: 0 },
        },
        {
          universalIdentifier: 'lead-owner-view-field',
          fieldMetadataUniversalIdentifier: 'lead-owner-field-uid',
          viewFieldGroupUniversalIdentifier: SYSTEM_GROUP_UNIVERSAL_IDENTIFIER,
          position: 8,
          overrides: { position: 1, isVisible: false },
        },
      ]),
    );

    expect(moves).toEqual([
      {
        id: 'lead-status-view-field-id',
        viewFieldGroupId: 'general-group-id',
        position: 0,
        overrides: null,
      },
      {
        id: 'lead-owner-view-field-id',
        viewFieldGroupId: 'general-group-id',
        position: 1,
        overrides: { isVisible: false },
      },
    ]);
  });
});
