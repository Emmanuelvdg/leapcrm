import {
  defineCommandMenuItem,
  isSelectAll,
  numberOfSelectedRecords,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import {
  LOG_COMPANY_ACTIVITY_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  LOG_COMPANY_ACTIVITY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineCommandMenuItem({
  universalIdentifier:
    LOG_COMPANY_ACTIVITY_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  availabilityObjectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company.universalIdentifier,
  frontComponentUniversalIdentifier:
    LOG_COMPANY_ACTIVITY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  label: 'Log activity',
  availabilityType: 'RECORD_SELECTION',
  conditionalAvailabilityExpression:
    !isSelectAll && numberOfSelectedRecords === 1,
});
