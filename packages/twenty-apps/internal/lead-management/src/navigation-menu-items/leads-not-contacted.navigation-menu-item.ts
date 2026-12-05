import {
  defineNavigationMenuItem,
  NavigationMenuItemType,
} from 'twenty-sdk/define';

import {
  LEADS_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  NOT_CONTACTED_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  NOT_CONTACTED_VIEW_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineNavigationMenuItem({
  universalIdentifier: NOT_CONTACTED_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  name: 'Not contacted',
  icon: 'IconPhoneOff',
  position: 5,
  type: NavigationMenuItemType.VIEW,
  viewUniversalIdentifier: NOT_CONTACTED_VIEW_UNIVERSAL_IDENTIFIER,
  folderUniversalIdentifier:
    LEADS_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
});
