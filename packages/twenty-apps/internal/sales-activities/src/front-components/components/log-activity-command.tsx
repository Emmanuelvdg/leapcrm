import {
  Command,
  useSelectedRecordIds,
  useUserId,
} from 'twenty-sdk/front-component';

import { logActivity } from 'src/front-components/utils/log-activity';
import { type ActivityTargetKind } from 'src/utils/activity-record';

type LogActivityCommandProps = {
  targetKind: ActivityTargetKind;
};

export const LogActivityCommand = ({ targetKind }: LogActivityCommandProps) => {
  const [recordId] = useSelectedRecordIds();
  const userId = useUserId();

  return (
    <Command
      execute={async () => {
        if (!recordId) {
          return;
        }

        await logActivity({ targetKind, recordId, userId });
      }}
    />
  );
};
