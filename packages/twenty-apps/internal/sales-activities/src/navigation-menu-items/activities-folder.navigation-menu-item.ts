import {
  defineNavigationMenuItem,
  NavigationMenuItemType,
} from 'twenty-sdk/define';

import {
  ACTIVITIES_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  APP_DISPLAY_NAME,
} from 'src/constants/universal-identifiers';

export default defineNavigationMenuItem({
  universalIdentifier:
    ACTIVITIES_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  name: APP_DISPLAY_NAME,
  icon: 'IconActivity',
  position: 2.5,
  type: NavigationMenuItemType.FOLDER,
});
