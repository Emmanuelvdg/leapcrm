import {
  definePageLayoutTab,
  PageLayoutTabLayoutMode,
  STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import {
  COMPANY_ACTIVITIES_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  COMPANY_ACTIVITIES_TAB_UNIVERSAL_IDENTIFIER,
  COMPANY_ACTIVITIES_WIDGET_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default definePageLayoutTab({
  universalIdentifier: COMPANY_ACTIVITIES_TAB_UNIVERSAL_IDENTIFIER,
  title: 'Activities',
  position: 25,
  icon: 'IconActivity',
  layoutMode: PageLayoutTabLayoutMode.CANVAS,
  pageLayoutUniversalIdentifier:
    STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.companyRecordPage
      .universalIdentifier,
  widgets: [
    {
      universalIdentifier: COMPANY_ACTIVITIES_WIDGET_UNIVERSAL_IDENTIFIER,
      title: 'Sales activities',
      type: 'FRONT_COMPONENT',
      configuration: {
        configurationType: 'FRONT_COMPONENT',
        frontComponentUniversalIdentifier:
          COMPANY_ACTIVITIES_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
      },
    },
  ],
});
