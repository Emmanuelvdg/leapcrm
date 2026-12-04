import { defineFrontComponent } from 'twenty-sdk/define';

import { LOG_OPPORTUNITY_ACTIVITY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { LogActivityCommand } from 'src/front-components/components/log-activity-command';

const LogOpportunityActivity = () => (
  <LogActivityCommand targetKind="opportunity" />
);

export default defineFrontComponent({
  universalIdentifier:
    LOG_OPPORTUNITY_ACTIVITY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'log-opportunity-activity',
  description:
    'Logs a sales activity on the selected deal with the owner and time filled in, and opens it.',
  component: LogOpportunityActivity,
  isHeadless: true,
});
