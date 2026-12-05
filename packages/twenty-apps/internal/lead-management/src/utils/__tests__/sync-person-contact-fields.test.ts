import { type CoreApiClient } from 'twenty-client-sdk/core';
import { describe, expect, it, vi } from 'vitest';

import {
  buildContactFieldsScanFilter,
  computePersonContactUpdate,
  getFirstOutboundAt,
  syncAllPeopleContactFields,
} from 'src/utils/sync-person-contact-fields';

const NOW = new Date('2026-12-04T12:00:00.000Z');

const person = (
  overrides: Partial<
    Parameters<typeof computePersonContactUpdate>[0]['person']
  >,
) => ({
  id: 'person-1',
  createdAt: '2026-12-04T10:00:00.000Z',
  leadStatus: 'NEW',
  lastContactAt: null,
  firstResponseMinutes: null,
  awaitingFirstContact: false,
  ...overrides,
});

describe('getFirstOutboundAt', () => {
  it('returns the new value when Last outbound goes from empty to set', () => {
    expect(
      getFirstOutboundAt({
        before: { lastOutboundAt: null },
        after: { lastOutboundAt: '2026-12-04T10:45:00.000Z' },
      }),
    ).toBe('2026-12-04T10:45:00.000Z');
  });

  it('returns null when Last outbound moves forward from an earlier contact', () => {
    expect(
      getFirstOutboundAt({
        before: { lastOutboundAt: '2026-12-04T10:45:00.000Z' },
        after: { lastOutboundAt: '2026-12-04T11:50:00.000Z' },
      }),
    ).toBeNull();
  });

  it('returns null without a before snapshot', () => {
    expect(
      getFirstOutboundAt({
        before: undefined,
        after: { lastOutboundAt: '2026-12-04T10:45:00.000Z' },
      }),
    ).toBeNull();
  });
});

describe('computePersonContactUpdate', () => {
  it('records the first response from the first outbound contact', () => {
    expect(
      computePersonContactUpdate({
        person: person({ lastContactAt: '2026-12-04T10:45:00.000Z' }),
        firstOutboundAt: '2026-12-04T10:45:00.000Z',
        notContactedAfterHours: 24,
        now: NOW,
      }),
    ).toEqual({ firstResponseMinutes: 45 });
  });

  it('leaves the first response empty without a first outbound contact', () => {
    expect(
      computePersonContactUpdate({
        person: person({ lastContactAt: '2026-12-04T11:50:00.000Z' }),
        notContactedAfterHours: 24,
        now: NOW,
      }),
    ).toBeNull();
  });

  it('never overwrites a recorded first response', () => {
    expect(
      computePersonContactUpdate({
        person: person({
          lastContactAt: '2026-12-04T11:50:00.000Z',
          firstResponseMinutes: 45,
        }),
        firstOutboundAt: '2026-12-04T11:50:00.000Z',
        notContactedAfterHours: 24,
        now: NOW,
      }),
    ).toBeNull();
  });

  it('clears Not contacted once the lead is contacted', () => {
    expect(
      computePersonContactUpdate({
        person: person({
          createdAt: '2026-12-01T10:00:00.000Z',
          lastContactAt: '2026-12-04T11:00:00.000Z',
          firstResponseMinutes: 10,
          awaitingFirstContact: true,
        }),
        notContactedAfterHours: 24,
        now: NOW,
      }),
    ).toEqual({ awaitingFirstContact: false });
  });

  it('sets Not contacted on a lead past the threshold with no contact', () => {
    expect(
      computePersonContactUpdate({
        person: person({ createdAt: '2026-12-04T08:00:00.000Z' }),
        notContactedAfterHours: 2,
        now: NOW,
      }),
    ).toEqual({ awaitingFirstContact: true });
  });

  it('clears Not contacted on a lead back inside a raised threshold', () => {
    expect(
      computePersonContactUpdate({
        person: person({
          createdAt: '2026-12-03T00:00:00.000Z',
          awaitingFirstContact: true,
        }),
        notContactedAfterHours: 48,
        now: NOW,
      }),
    ).toEqual({ awaitingFirstContact: false });
  });
});

describe('buildContactFieldsScanFilter', () => {
  it('selects flagged people created after the cutoff so a raised threshold clears them', () => {
    const filter = buildContactFieldsScanFilter({
      notContactedAfterHours: 48,
      now: NOW,
    });

    expect(filter.or).toContainEqual({
      and: [
        { awaitingFirstContact: { eq: true } },
        {
          or: expect.arrayContaining([
            { createdAt: { gt: '2026-12-02T12:00:00.000Z' } },
          ]),
        },
      ],
    });
  });

  it('does not scan for first responses to backfill', () => {
    expect(
      JSON.stringify(
        buildContactFieldsScanFilter({ notContactedAfterHours: 24, now: NOW }),
      ),
    ).not.toContain('firstResponseMinutes');
  });
});

describe('syncAllPeopleContactFields', () => {
  it('writes people receiving the same flag in one update-many call', async () => {
    const query = vi.fn().mockResolvedValue({
      people: {
        edges: [
          person({ id: 'person-1', createdAt: '2026-12-01T00:00:00.000Z' }),
          person({ id: 'person-2', createdAt: '2026-12-02T00:00:00.000Z' }),
          person({
            id: 'person-3',
            createdAt: '2026-12-04T11:00:00.000Z',
            awaitingFirstContact: true,
          }),
        ].map((node) => ({ node })),
        pageInfo: { hasNextPage: false, endCursor: null },
      },
    });
    const mutation = vi.fn().mockResolvedValue({});

    const result = await syncAllPeopleContactFields({
      client: { query, mutation } as unknown as CoreApiClient,
      notContactedAfterHours: 24,
      now: NOW,
    });

    expect(result).toEqual({ updatedCount: 3, isComplete: true });
    expect(mutation.mock.calls.map(([request]) => request)).toEqual([
      {
        updatePeople: {
          __args: {
            filter: { id: { in: ['person-1', 'person-2'] } },
            data: { awaitingFirstContact: true },
          },
          id: true,
        },
      },
      {
        updatePeople: {
          __args: {
            filter: { id: { in: ['person-3'] } },
            data: { awaitingFirstContact: false },
          },
          id: true,
        },
      },
    ]);
  });
});
