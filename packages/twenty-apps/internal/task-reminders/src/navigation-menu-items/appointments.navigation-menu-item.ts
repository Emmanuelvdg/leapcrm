import {
  defineNavigationMenuItem,
  NavigationMenuItemType,
} from 'twenty-sdk/define';

import {
  AGENDA_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  APPOINTMENTS_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  APPOINTMENTS_VIEW_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineNavigationMenuItem({
  universalIdentifier: APPOINTMENTS_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  name: 'Appointments',
  icon: 'IconCalendarTime',
  position: 2,
  type: NavigationMenuItemType.VIEW,
  viewUniversalIdentifier: APPOINTMENTS_VIEW_UNIVERSAL_IDENTIFIER,
  folderUniversalIdentifier:
    AGENDA_FOLDER_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
});
