import {
  defineNavigationMenuItem,
  NavigationMenuItemType,
} from 'twenty-sdk/define';

import {
  AGENDA_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  MY_AGENDA_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  MY_AGENDA_VIEW_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineNavigationMenuItem({
  universalIdentifier: MY_AGENDA_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  name: 'My agenda',
  icon: 'IconCalendarEvent',
  position: 0,
  type: NavigationMenuItemType.VIEW,
  viewUniversalIdentifier: MY_AGENDA_VIEW_UNIVERSAL_IDENTIFIER,
  folderUniversalIdentifier:
    AGENDA_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
});
