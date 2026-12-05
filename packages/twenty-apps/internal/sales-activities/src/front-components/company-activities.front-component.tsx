import { defineFrontComponent } from 'twenty-sdk/define';

import { COMPANY_ACTIVITIES_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { ActivityList } from 'src/front-components/components/activity-list';

const CompanyActivities = () => <ActivityList targetKind="company" />;

export default defineFrontComponent({
  universalIdentifier: COMPANY_ACTIVITIES_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'company-activities',
  description:
    'Lists the sales activities logged on a company and on its people, newest first.',
  component: CompanyActivities,
});
