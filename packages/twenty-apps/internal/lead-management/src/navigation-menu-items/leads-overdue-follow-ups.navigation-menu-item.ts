import {
  defineNavigationMenuItem,
  NavigationMenuItemType,
} from 'twenty-sdk/define';

import {
  LEADS_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  OVERDUE_FOLLOW_UPS_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  OVERDUE_FOLLOW_UPS_VIEW_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineNavigationMenuItem({
  universalIdentifier:
    OVERDUE_FOLLOW_UPS_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  name: 'Overdue follow-ups',
  icon: 'IconAlarm',
  position: 4,
  type: NavigationMenuItemType.VIEW,
  viewUniversalIdentifier: OVERDUE_FOLLOW_UPS_VIEW_UNIVERSAL_IDENTIFIER,
  folderUniversalIdentifier:
    LEADS_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
});
