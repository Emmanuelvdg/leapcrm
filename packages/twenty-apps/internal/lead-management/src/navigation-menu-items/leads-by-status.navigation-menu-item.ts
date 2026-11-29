import {
  defineNavigationMenuItem,
  NavigationMenuItemType,
} from 'twenty-sdk/define';

import {
  LEADS_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  LEADS_BY_STATUS_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  LEADS_BY_STATUS_VIEW_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineNavigationMenuItem({
  universalIdentifier:
    LEADS_BY_STATUS_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  name: 'Leads by status',
  icon: 'IconLayoutKanban',
  position: 1,
  type: NavigationMenuItemType.VIEW,
  viewUniversalIdentifier: LEADS_BY_STATUS_VIEW_UNIVERSAL_IDENTIFIER,
  folderUniversalIdentifier:
    LEADS_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
});
