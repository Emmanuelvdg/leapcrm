import { defineFrontComponent } from 'twenty-sdk/define';

import { LOG_COMPANY_ACTIVITY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { LogActivityCommand } from 'src/front-components/components/log-activity-command';

const LogCompanyActivity = () => <LogActivityCommand targetKind="company" />;

export default defineFrontComponent({
  universalIdentifier:
    LOG_COMPANY_ACTIVITY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'log-company-activity',
  description:
    'Logs a sales activity on the selected company with the owner and time filled in, and opens it.',
  component: LogCompanyActivity,
  isHeadless: true,
});
