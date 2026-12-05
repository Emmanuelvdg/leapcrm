import { defineFrontComponent } from 'twenty-sdk/define';

import { OPPORTUNITY_ACTIVITIES_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { ActivityList } from 'src/front-components/components/activity-list';

const OpportunityActivities = () => <ActivityList targetKind="opportunity" />;

export default defineFrontComponent({
  universalIdentifier:
    OPPORTUNITY_ACTIVITIES_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'opportunity-activities',
  description: 'Lists the sales activities logged on a deal, newest first.',
  component: OpportunityActivities,
});
