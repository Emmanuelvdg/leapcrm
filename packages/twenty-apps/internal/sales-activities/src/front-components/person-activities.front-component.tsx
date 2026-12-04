import { defineFrontComponent } from 'twenty-sdk/define';

import { PERSON_ACTIVITIES_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { ActivityList } from 'src/front-components/components/activity-list';

const PersonActivities = () => <ActivityList targetKind="person" />;

export default defineFrontComponent({
  universalIdentifier: PERSON_ACTIVITIES_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'person-activities',
  description: 'Lists the sales activities logged on a person, newest first.',
  component: PersonActivities,
});
