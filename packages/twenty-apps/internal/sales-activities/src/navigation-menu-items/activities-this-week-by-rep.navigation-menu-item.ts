import {
  defineNavigationMenuItem,
  NavigationMenuItemType,
} from 'twenty-sdk/define';

import {
  ACTIVITIES_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  THIS_WEEK_BY_REP_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  THIS_WEEK_BY_REP_VIEW_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineNavigationMenuItem({
  universalIdentifier:
    THIS_WEEK_BY_REP_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  name: 'This week by rep',
  icon: 'IconUsers',
  position: 1,
  type: NavigationMenuItemType.VIEW,
  viewUniversalIdentifier: THIS_WEEK_BY_REP_VIEW_UNIVERSAL_IDENTIFIER,
  folderUniversalIdentifier:
    ACTIVITIES_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
});
