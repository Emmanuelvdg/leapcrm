import {
  defineNavigationMenuItem,
  NavigationMenuItemType,
} from 'twenty-sdk/define';

import {
  ACTIVITIES_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  MY_ACTIVITIES_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  MY_ACTIVITIES_VIEW_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineNavigationMenuItem({
  universalIdentifier: MY_ACTIVITIES_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  name: 'My activities',
  icon: 'IconUserCheck',
  position: 0,
  type: NavigationMenuItemType.VIEW,
  viewUniversalIdentifier: MY_ACTIVITIES_VIEW_UNIVERSAL_IDENTIFIER,
  folderUniversalIdentifier:
    ACTIVITIES_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
});
