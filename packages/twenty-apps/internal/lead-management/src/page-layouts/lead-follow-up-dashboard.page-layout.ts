import {
  AggregateOperations,
  definePageLayout,
  PageLayoutTabLayoutMode,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { OPEN_LEAD_STATUSES } from 'src/constants/lead-status';
import {
  LEAD_FOLLOW_UP_DASHBOARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
  LEAD_FOLLOW_UP_DASHBOARD_TAB_UNIVERSAL_IDENTIFIER,
  LEAD_FOLLOW_UP_LEADS_BY_OWNER_WIDGET_UNIVERSAL_IDENTIFIER,
  LEAD_FOLLOW_UP_LEADS_BY_SOURCE_WIDGET_UNIVERSAL_IDENTIFIER,
  LEAD_FOLLOW_UP_LEADS_BY_STATUS_WIDGET_UNIVERSAL_IDENTIFIER,
  LEAD_FOLLOW_UP_NO_ACTIVE_TASK_WIDGET_UNIVERSAL_IDENTIFIER,
  LEAD_FOLLOW_UP_NOT_CONTACTED_WIDGET_UNIVERSAL_IDENTIFIER,
  LEAD_FOLLOW_UP_OPEN_LEADS_WIDGET_UNIVERSAL_IDENTIFIER,
  LEAD_FOLLOW_UP_OVERDUE_FOLLOW_UPS_WIDGET_UNIVERSAL_IDENTIFIER,
  LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  PERSON_AWAITING_FIRST_CONTACT_FIELD_UNIVERSAL_IDENTIFIER,
  PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
  PERSON_OPEN_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
  PERSON_OVERDUE_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

const personObjectUniversalIdentifier =
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier;
const personFields = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields;

const CHART_DEFAULTS = {
  timezone: 'UTC',
  firstDayOfTheWeek: 1,
} as const;

// Chart-config values the SDK does not export as enums.
const BAR_CHART_DEFAULTS = {
  ...CHART_DEFAULTS,
  layout: 'VERTICAL',
  primaryAxisOrderBy: 'VALUE_DESC',
  axisNameDisplay: 'NONE',
  color: 'auto',
} as const;

const OPEN_LEADS_FILTER = {
  fieldMetadataUniversalIdentifier: LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
  operand: 'IS',
  value: JSON.stringify(OPEN_LEAD_STATUSES),
};

const countOpenLeadsWidget = ({
  universalIdentifier,
  title,
  column,
  extraFilters,
}: {
  universalIdentifier: string;
  title: string;
  column: number;
  extraFilters: {
    fieldMetadataUniversalIdentifier: string;
    operand: string;
    value: string;
  }[];
}) => ({
  universalIdentifier,
  title,
  type: 'GRAPH',
  objectUniversalIdentifier: personObjectUniversalIdentifier,
  gridPosition: { row: 0, column, rowSpan: 2, columnSpan: 3 },
  configuration: {
    configurationType: 'AGGREGATE_CHART' as const,
    aggregateFieldMetadataUniversalIdentifier:
      personFields.name.universalIdentifier,
    aggregateOperation: AggregateOperations.COUNT,
    displayDataLabel: true,
    ...CHART_DEFAULTS,
    filter: { recordFilters: [OPEN_LEADS_FILTER, ...extraFilters] },
  },
});

// The three counts use the same filters as the No active task, Overdue
// follow-ups and Not contacted views.
export default definePageLayout({
  universalIdentifier:
    LEAD_FOLLOW_UP_DASHBOARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
  name: 'Lead follow-up',
  type: 'STANDALONE_PAGE',
  tabs: [
    {
      universalIdentifier: LEAD_FOLLOW_UP_DASHBOARD_TAB_UNIVERSAL_IDENTIFIER,
      title: 'Overview',
      position: 0,
      icon: 'IconChartBar',
      layoutMode: PageLayoutTabLayoutMode.GRID,
      widgets: [
        countOpenLeadsWidget({
          universalIdentifier:
            LEAD_FOLLOW_UP_OPEN_LEADS_WIDGET_UNIVERSAL_IDENTIFIER,
          title: 'Open leads',
          column: 0,
          extraFilters: [],
        }),
        countOpenLeadsWidget({
          universalIdentifier:
            LEAD_FOLLOW_UP_NO_ACTIVE_TASK_WIDGET_UNIVERSAL_IDENTIFIER,
          title: 'No active task',
          column: 3,
          extraFilters: [
            {
              fieldMetadataUniversalIdentifier:
                PERSON_OPEN_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
              operand: 'IS',
              value: '0',
            },
          ],
        }),
        countOpenLeadsWidget({
          universalIdentifier:
            LEAD_FOLLOW_UP_OVERDUE_FOLLOW_UPS_WIDGET_UNIVERSAL_IDENTIFIER,
          title: 'Overdue follow-ups',
          column: 6,
          extraFilters: [
            {
              fieldMetadataUniversalIdentifier:
                PERSON_OVERDUE_TASK_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
              operand: 'GREATER_THAN_OR_EQUAL',
              value: '1',
            },
          ],
        }),
        countOpenLeadsWidget({
          universalIdentifier:
            LEAD_FOLLOW_UP_NOT_CONTACTED_WIDGET_UNIVERSAL_IDENTIFIER,
          title: 'Not contacted',
          column: 9,
          extraFilters: [
            {
              fieldMetadataUniversalIdentifier:
                PERSON_AWAITING_FIRST_CONTACT_FIELD_UNIVERSAL_IDENTIFIER,
              operand: 'IS',
              value: 'true',
            },
          ],
        }),
        {
          universalIdentifier:
            LEAD_FOLLOW_UP_LEADS_BY_OWNER_WIDGET_UNIVERSAL_IDENTIFIER,
          title: 'Open leads by owner',
          type: 'GRAPH',
          objectUniversalIdentifier: personObjectUniversalIdentifier,
          gridPosition: { row: 2, column: 0, rowSpan: 6, columnSpan: 12 },
          configuration: {
            configurationType: 'BAR_CHART',
            aggregateFieldMetadataUniversalIdentifier:
              personFields.name.universalIdentifier,
            aggregateOperation: AggregateOperations.COUNT,
            primaryAxisGroupByFieldMetadataUniversalIdentifier:
              PERSON_LEAD_OWNER_FIELD_UNIVERSAL_IDENTIFIER,
            ...BAR_CHART_DEFAULTS,
            filter: { recordFilters: [OPEN_LEADS_FILTER] },
          },
        },
        {
          universalIdentifier:
            LEAD_FOLLOW_UP_LEADS_BY_STATUS_WIDGET_UNIVERSAL_IDENTIFIER,
          title: 'Leads by status',
          type: 'GRAPH',
          objectUniversalIdentifier: personObjectUniversalIdentifier,
          gridPosition: { row: 8, column: 0, rowSpan: 6, columnSpan: 6 },
          configuration: {
            configurationType: 'PIE_CHART',
            aggregateFieldMetadataUniversalIdentifier:
              personFields.name.universalIdentifier,
            aggregateOperation: AggregateOperations.COUNT,
            groupByFieldMetadataUniversalIdentifier:
              LEAD_STATUS_FIELD_UNIVERSAL_IDENTIFIER,
            displayLegend: true,
            hideEmptyCategory: true,
            ...CHART_DEFAULTS,
          },
        },
        // Grouped by how the lead was created (form, import, manual, ...):
        // the marketing Lead source field belongs to the Lead capture app,
        // and referencing it would make this app uninstallable without it.
        {
          universalIdentifier:
            LEAD_FOLLOW_UP_LEADS_BY_SOURCE_WIDGET_UNIVERSAL_IDENTIFIER,
          title: 'Open leads by source',
          type: 'GRAPH',
          objectUniversalIdentifier: personObjectUniversalIdentifier,
          gridPosition: { row: 8, column: 6, rowSpan: 6, columnSpan: 6 },
          configuration: {
            configurationType: 'BAR_CHART',
            aggregateFieldMetadataUniversalIdentifier:
              personFields.name.universalIdentifier,
            aggregateOperation: AggregateOperations.COUNT,
            primaryAxisGroupByFieldMetadataUniversalIdentifier:
              personFields.createdBy.universalIdentifier,
            primaryAxisGroupBySubFieldName: 'source',
            ...BAR_CHART_DEFAULTS,
            filter: { recordFilters: [OPEN_LEADS_FILTER] },
          },
        },
      ],
    },
  ],
});
