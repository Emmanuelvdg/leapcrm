import { type CoreApiClient } from 'twenty-client-sdk/core';
import { describe, expect, it, vi } from 'vitest';

import { runFullFollowUpRecompute } from 'src/utils/run-follow-up-refresh';

const NOW = new Date('2026-12-04T12:00:00.000Z');

describe('runFullFollowUpRecompute', () => {
  it('still syncs the contact fields when the task rollups fail', async () => {
    const query = vi.fn(async (request: Record<string, unknown>) => {
      const [connectionName] = Object.keys(request);

      if (connectionName === 'taskTargets') {
        throw new Error('Field "targetPersonId" is not defined');
      }

      return {
        [connectionName]: {
          edges: [],
          pageInfo: { hasNextPage: false, endCursor: null },
        },
      };
    });

    const result = await runFullFollowUpRecompute({
      client: { query, mutation: vi.fn() } as unknown as CoreApiClient,
      now: NOW,
      deadlineAt: Date.now() + 60_000,
    });

    expect(result).toEqual({
      taskRollups: { error: 'Field "targetPersonId" is not defined' },
      contactFields: { updatedCount: 0, isComplete: true },
    });
    expect(query).toHaveBeenCalledWith(
      expect.objectContaining({ people: expect.anything() }),
    );
  });
});
