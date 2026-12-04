import { CoreApiClient } from 'twenty-client-sdk/core';
import {
  enqueueSnackbar,
  openSidePanelPage,
  SidePanelPages,
} from 'twenty-sdk/front-component';

import { SALES_ACTIVITY_OBJECT_NAME_SINGULAR } from 'src/constants/activity-settings';
import {
  type ActivityTargetKind,
  buildActivitySubject,
  TARGET_JOIN_COLUMN_BY_KIND,
} from 'src/utils/activity-record';
import {
  createSalesActivity,
  fetchTargetName,
  findWorkspaceMemberIdByUserId,
} from 'src/utils/activity-records';

type LogActivityParams = {
  targetKind: ActivityTargetKind;
  recordId: string;
  userId: string | null;
};

// Creates the activity with the target, owner and time already filled, then
// opens it so the rep only picks the type and outcome and adds notes.
export const logActivity = async ({
  targetKind,
  recordId,
  userId,
}: LogActivityParams): Promise<string | null> => {
  try {
    const client = new CoreApiClient();
    const [ownerId, targetName] = await Promise.all([
      findWorkspaceMemberIdByUserId(client, userId),
      fetchTargetName(client, targetKind, recordId),
    ]);

    const activityId = await createSalesActivity(client, {
      name: buildActivitySubject(targetName),
      occurredAt: new Date().toISOString(),
      [TARGET_JOIN_COLUMN_BY_KIND[targetKind]]: recordId,
      ...(ownerId !== null ? { ownerId } : {}),
    });

    await openSidePanelPage({
      page: SidePanelPages.ViewRecord,
      objectNameSingular: SALES_ACTIVITY_OBJECT_NAME_SINGULAR,
      recordId: activityId,
      resetNavigationStack: true,
    });

    return activityId;
  } catch (error) {
    console.error(
      `Sales activities could not log an activity on ${targetKind} ${recordId}: ${error instanceof Error ? error.message : String(error)}`,
    );
    await enqueueSnackbar({
      message: 'Could not log the activity. Try again in a minute.',
      variant: 'error',
    });

    return null;
  }
};
