import {
  defineNavigationMenuItem,
  NavigationMenuItemType,
} from 'twenty-sdk/define';

import {
  LEADS_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  UNASSIGNED_LEADS_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  UNASSIGNED_LEADS_VIEW_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineNavigationMenuItem({
  universalIdentifier:
    UNASSIGNED_LEADS_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  name: 'Unassigned leads',
  icon: 'IconTargetArrow',
  position: 2,
  type: NavigationMenuItemType.VIEW,
  viewUniversalIdentifier: UNASSIGNED_LEADS_VIEW_UNIVERSAL_IDENTIFIER,
  folderUniversalIdentifier:
    LEADS_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
});
