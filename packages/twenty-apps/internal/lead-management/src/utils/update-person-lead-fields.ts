import { type CoreApiClient } from 'twenty-client-sdk/core';

import { type LeadStatusUpdate } from 'src/utils/compute-lead-status-update';
import { executeWithRetry } from 'src/utils/execute-with-retry';

export const updatePersonLeadFields = async ({
  client,
  personId,
  data,
  deadlineAt,
}: {
  client: CoreApiClient;
  personId: string;
  data: LeadStatusUpdate;
  deadlineAt?: number;
}): Promise<void> => {
  // The generated client only knows these fields once the app is installed.
  const personData: Record<string, unknown> = { ...data };

  await executeWithRetry(
    () =>
      client.mutation({
        updatePerson: {
          __args: { id: personId, data: personData },
          id: true,
        },
      }),
    { deadlineAt },
  );
};
