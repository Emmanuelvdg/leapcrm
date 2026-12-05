import { defineApplication, FieldType } from 'twenty-sdk/define';

import {
  DEFAULT_NOT_CONTACTED_AFTER_HOURS,
  NOT_CONTACTED_AFTER_HOURS_VARIABLE_NAME,
} from 'src/constants/follow-up-settings';
import {
  APP_DESCRIPTION,
  APP_DISPLAY_NAME,
  APPLICATION_UNIVERSAL_IDENTIFIER,
  NOT_CONTACTED_AFTER_HOURS_VARIABLE_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineApplication({
  universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  author: 'clicksy.ai',
  category: 'Productivity',
  displayName: APP_DISPLAY_NAME,
  description: APP_DESCRIPTION,
  applicationVariables: {
    [NOT_CONTACTED_AFTER_HOURS_VARIABLE_NAME]: {
      universalIdentifier:
        NOT_CONTACTED_AFTER_HOURS_VARIABLE_UNIVERSAL_IDENTIFIER,
      description:
        'How many hours after creation a lead with no contact yet appears in "Not contacted".',
      type: FieldType.NUMBER,
      value: DEFAULT_NOT_CONTACTED_AFTER_HOURS,
      isSecret: false,
    },
  },
});
