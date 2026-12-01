import { type CoreApiClient } from 'twenty-client-sdk/core';
import { describe, expect, it, vi } from 'vitest';

import {
  syncLeadStatusOnLeadStatusChanged,
  syncLeadStatusOnPersonCreated,
} from 'src/utils/sync-person-lead-status';

const NOW = new Date('2026-11-29T10:00:00.000Z');
const CREATED_AT = '2026-11-29T09:00:00.000Z';

const createClient = (currentPerson: unknown) => {
  const query = vi.fn().mockResolvedValue({
    people: { edges: currentPerson ? [{ node: currentPerson }] : [] },
  });
  const mutation = vi.fn().mockResolvedValue({});

  return {
    client: { query, mutation } as unknown as CoreApiClient,
    mutation,
  };
};

const writtenData = (mutation: ReturnType<typeof vi.fn>) =>
  mutation.mock.calls[0]?.[0]?.updatePerson?.__args?.data;

describe('syncLeadStatusOnPersonCreated', () => {
  it('gives a new person without a status the status New from its creation time', async () => {
    const { client, mutation } = createClient({
      id: 'person-1',
      leadStatus: null,
      leadStatusChangedAt: null,
    });

    await syncLeadStatusOnPersonCreated({
      client,
      personId: 'person-1',
      person: {
        leadStatus: null,
        createdAt: CREATED_AT,
        createdBy: { source: 'MANUAL' },
      },
      now: NOW,
    });

    expect(writtenData(mutation)).toEqual({
      leadStatus: 'NEW',
      leadStatusChangedAt: CREATED_AT,
    });
  });

  it.each(['CONTACTED', 'QUALIFIED', 'CONVERTED'])(
    'does not overwrite a status set to %s before the delayed job ran',
    async (currentStatus) => {
      const { client, mutation } = createClient({
        id: 'person-1',
        leadStatus: currentStatus,
        leadStatusChangedAt: '2026-11-29T09:30:00.000Z',
      });

      await syncLeadStatusOnPersonCreated({
        client,
        personId: 'person-1',
        person: {
          leadStatus: null,
          createdAt: CREATED_AT,
          createdBy: { source: 'MANUAL' },
        },
        now: NOW,
      });

      expect(mutation).not.toHaveBeenCalled();
    },
  );

  it('only starts the clock when the current status has no change date yet', async () => {
    const { client, mutation } = createClient({
      id: 'person-1',
      leadStatus: 'CONTACTED',
      leadStatusChangedAt: null,
    });

    await syncLeadStatusOnPersonCreated({
      client,
      personId: 'person-1',
      person: {
        leadStatus: null,
        createdAt: CREATED_AT,
        createdBy: { source: 'MANUAL' },
      },
      now: NOW,
    });

    expect(writtenData(mutation)).toEqual({ leadStatusChangedAt: CREATED_AT });
  });

  it('does nothing when the person no longer exists', async () => {
    const { client, mutation } = createClient(null);

    await syncLeadStatusOnPersonCreated({
      client,
      personId: 'person-1',
      person: { leadStatus: null, createdBy: { source: 'MANUAL' } },
      now: NOW,
    });

    expect(mutation).not.toHaveBeenCalled();
  });
});

describe('syncLeadStatusOnLeadStatusChanged', () => {
  it('stamps the time of the status change', async () => {
    const { client, mutation } = createClient({
      id: 'person-1',
      leadStatus: 'CONTACTED',
      leadStatusChangedAt: CREATED_AT,
    });

    await syncLeadStatusOnLeadStatusChanged({
      client,
      personId: 'person-1',
      before: { leadStatus: 'NEW' },
      after: {
        leadStatus: 'CONTACTED',
        updatedAt: '2026-11-29T09:30:00.000Z',
      },
      now: NOW,
    });

    expect(writtenData(mutation)).toEqual({
      leadStatusChangedAt: '2026-11-29T09:30:00.000Z',
    });
  });

  it('does not write a stale change time over a newer one', async () => {
    const { client, mutation } = createClient({
      id: 'person-1',
      leadStatus: 'QUALIFIED',
      leadStatusChangedAt: '2026-11-29T09:45:00.000Z',
    });

    await syncLeadStatusOnLeadStatusChanged({
      client,
      personId: 'person-1',
      before: { leadStatus: 'NEW' },
      after: {
        leadStatus: 'CONTACTED',
        updatedAt: '2026-11-29T09:30:00.000Z',
      },
      now: NOW,
    });

    expect(mutation).not.toHaveBeenCalled();
  });

  it('does nothing when the status did not change', async () => {
    const { client, mutation } = createClient({
      id: 'person-1',
      leadStatus: 'QUALIFIED',
      leadStatusChangedAt: null,
    });

    await syncLeadStatusOnLeadStatusChanged({
      client,
      personId: 'person-1',
      before: { leadStatus: 'QUALIFIED' },
      after: { leadStatus: 'QUALIFIED' },
      now: NOW,
    });

    expect(mutation).not.toHaveBeenCalled();
  });
});
