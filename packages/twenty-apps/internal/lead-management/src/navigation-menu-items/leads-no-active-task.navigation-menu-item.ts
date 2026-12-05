import {
  defineNavigationMenuItem,
  NavigationMenuItemType,
} from 'twenty-sdk/define';

import {
  LEADS_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  NO_ACTIVE_TASK_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  NO_ACTIVE_TASK_VIEW_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineNavigationMenuItem({
  universalIdentifier: NO_ACTIVE_TASK_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  name: 'No active task',
  icon: 'IconChecklist',
  position: 3,
  type: NavigationMenuItemType.VIEW,
  viewUniversalIdentifier: NO_ACTIVE_TASK_VIEW_UNIVERSAL_IDENTIFIER,
  folderUniversalIdentifier:
    LEADS_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
});
