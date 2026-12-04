import {
  defineCommandMenuItem,
  isSelectAll,
  numberOfSelectedRecords,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import {
  LOG_OPPORTUNITY_ACTIVITY_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  LOG_OPPORTUNITY_ACTIVITY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineCommandMenuItem({
  universalIdentifier:
    LOG_OPPORTUNITY_ACTIVITY_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  availabilityObjectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity.universalIdentifier,
  frontComponentUniversalIdentifier:
    LOG_OPPORTUNITY_ACTIVITY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  label: 'Log activity',
  availabilityType: 'RECORD_SELECTION',
  conditionalAvailabilityExpression:
    !isSelectAll && numberOfSelectedRecords === 1,
});
