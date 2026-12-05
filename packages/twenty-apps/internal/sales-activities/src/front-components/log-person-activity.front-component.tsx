import { defineFrontComponent } from 'twenty-sdk/define';

import { LOG_PERSON_ACTIVITY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { LogActivityCommand } from 'src/front-components/components/log-activity-command';

const LogPersonActivity = () => <LogActivityCommand targetKind="person" />;

export default defineFrontComponent({
  universalIdentifier: LOG_PERSON_ACTIVITY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'log-person-activity',
  description:
    'Logs a sales activity on the selected person with the owner and time filled in, and opens it.',
  component: LogPersonActivity,
  isHeadless: true,
});
