import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { TASK_TYPE } from 'src/constants/task-type';
import {
  TASK_TYPE_CALL_OPTION_ID,
  TASK_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
  TASK_TYPE_FOLLOW_UP_OPTION_ID,
  TASK_TYPE_MEETING_OPTION_ID,
  TASK_TYPE_SITE_VISIT_OPTION_ID,
  TASK_TYPE_TO_DO_OPTION_ID,
} from 'src/constants/universal-identifiers';

// The server places app fields in the record page's System section and refuses
// an app view field for the same pair, so moving them to General is a manual
// layout step (see README).
export default defineField({
  universalIdentifier: TASK_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task.universalIdentifier,
  name: 'taskType',
  type: FieldType.SELECT,
  label: 'Type',
  description:
    'What kind of task this is. Meetings and site visits are appointments.',
  icon: 'IconCategory',
  isNullable: true,
  defaultValue: `'${TASK_TYPE.TO_DO}'`,
  options: [
    {
      id: TASK_TYPE_CALL_OPTION_ID,
      value: TASK_TYPE.CALL,
      label: 'Call',
      color: 'blue',
      position: 0,
    },
    {
      id: TASK_TYPE_MEETING_OPTION_ID,
      value: TASK_TYPE.MEETING,
      label: 'Meeting',
      color: 'purple',
      position: 1,
    },
    {
      id: TASK_TYPE_FOLLOW_UP_OPTION_ID,
      value: TASK_TYPE.FOLLOW_UP,
      label: 'Follow-up',
      color: 'orange',
      position: 2,
    },
    {
      id: TASK_TYPE_SITE_VISIT_OPTION_ID,
      value: TASK_TYPE.SITE_VISIT,
      label: 'Site visit',
      color: 'green',
      position: 3,
    },
    {
      id: TASK_TYPE_TO_DO_OPTION_ID,
      value: TASK_TYPE.TO_DO,
      label: 'To-do',
      color: 'gray',
      position: 4,
    },
  ],
});
