import {
  defineNavigationMenuItem,
  NavigationMenuItemType,
} from 'twenty-sdk/define';

import {
  AGENDA_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  MY_OVERDUE_TASKS_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  MY_OVERDUE_TASKS_VIEW_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineNavigationMenuItem({
  universalIdentifier:
    MY_OVERDUE_TASKS_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  name: 'My overdue',
  icon: 'IconAlarm',
  position: 1,
  type: NavigationMenuItemType.VIEW,
  viewUniversalIdentifier: MY_OVERDUE_TASKS_VIEW_UNIVERSAL_IDENTIFIER,
  folderUniversalIdentifier:
    AGENDA_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
});
