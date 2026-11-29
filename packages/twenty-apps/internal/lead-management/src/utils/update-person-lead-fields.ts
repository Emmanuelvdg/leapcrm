import { type CoreApiClient } from 'twenty-client-sdk/core';

import { type LeadStatusUpdate } from 'src/utils/compute-lead-status-update';

export const updatePersonLeadFields = async ({
  client,
  personId,
  data,
}: {
  client: CoreApiClient;
  personId: string;
  data: LeadStatusUpdate;
}): Promise<void> => {
  // The generated client only knows these fields once the app is installed.
  const personData: Record<string, unknown> = { ...data };

  await client.mutation({
    updatePerson: { __args: { id: personId, data: personData }, id: true },
  });
};
