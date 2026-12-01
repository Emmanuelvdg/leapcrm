import { definePageLayout, PageLayoutTabLayoutMode } from 'twenty-sdk/define';

import {
  SALES_TEAM_FIELDS_TAB_UNIVERSAL_IDENTIFIER,
  SALES_TEAM_FIELDS_WIDGET_UNIVERSAL_IDENTIFIER,
  SALES_TEAM_HIERARCHY_TAB_UNIVERSAL_IDENTIFIER,
  SALES_TEAM_HIERARCHY_WIDGET_UNIVERSAL_IDENTIFIER,
  SALES_TEAM_OBJECT_UNIVERSAL_IDENTIFIER,
  SALES_TEAM_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
  SALES_TEAM_TIMELINE_TAB_UNIVERSAL_IDENTIFIER,
  SALES_TEAM_TIMELINE_WIDGET_UNIVERSAL_IDENTIFIER,
  TEAM_HIERARCHY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default definePageLayout({
  universalIdentifier: SALES_TEAM_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
  name: 'Sales Team Record Page',
  type: 'RECORD_PAGE',
  objectUniversalIdentifier: SALES_TEAM_OBJECT_UNIVERSAL_IDENTIFIER,
  tabs: [
    {
      universalIdentifier: SALES_TEAM_HIERARCHY_TAB_UNIVERSAL_IDENTIFIER,
      title: 'Team',
      position: 0,
      icon: 'IconHierarchy2',
      layoutMode: PageLayoutTabLayoutMode.CANVAS,
      widgets: [
        {
          universalIdentifier: SALES_TEAM_HIERARCHY_WIDGET_UNIVERSAL_IDENTIFIER,
          title: 'Sub-teams and members',
          type: 'FRONT_COMPONENT',
          configuration: {
            configurationType: 'FRONT_COMPONENT',
            frontComponentUniversalIdentifier:
              TEAM_HIERARCHY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
          },
        },
      ],
    },
    {
      universalIdentifier: SALES_TEAM_FIELDS_TAB_UNIVERSAL_IDENTIFIER,
      title: 'Details',
      position: 10,
      icon: 'IconListDetails',
      layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
      widgets: [
        {
          universalIdentifier: SALES_TEAM_FIELDS_WIDGET_UNIVERSAL_IDENTIFIER,
          title: 'Details',
          type: 'FIELDS',
          configuration: { configurationType: 'FIELDS' },
        },
      ],
    },
    {
      universalIdentifier: SALES_TEAM_TIMELINE_TAB_UNIVERSAL_IDENTIFIER,
      title: 'Timeline',
      position: 20,
      icon: 'IconTimelineEvent',
      layoutMode: PageLayoutTabLayoutMode.CANVAS,
      widgets: [
        {
          universalIdentifier: SALES_TEAM_TIMELINE_WIDGET_UNIVERSAL_IDENTIFIER,
          title: 'Timeline',
          type: 'TIMELINE',
          configuration: { configurationType: 'TIMELINE' },
        },
      ],
    },
  ],
});
