import {
  defineNavigationMenuItem,
  NavigationMenuItemType,
} from 'twenty-sdk/define';

import {
  APP_DISPLAY_NAME,
  TEAM_TREE_NAV_UNIVERSAL_IDENTIFIER,
  TEAM_TREE_VIEW_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineNavigationMenuItem({
  universalIdentifier: TEAM_TREE_NAV_UNIVERSAL_IDENTIFIER,
  name: APP_DISPLAY_NAME,
  icon: 'IconUsersGroup',
  position: 2.6,
  type: NavigationMenuItemType.VIEW,
  viewUniversalIdentifier: TEAM_TREE_VIEW_UNIVERSAL_IDENTIFIER,
});
