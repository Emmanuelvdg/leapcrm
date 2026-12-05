import { describe, expect, it } from 'vitest';

import { computePersonContactUpdate } from 'src/utils/sync-person-contact-fields';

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
  lastOutboundAt: null,
  firstResponseMinutes: null,
  awaitingFirstContact: false,
  ...overrides,
});

describe('computePersonContactUpdate', () => {
  it('records the first response and keeps the lead out of Not contacted', () => {
    expect(
      computePersonContactUpdate({
        person: person({
          lastContactAt: '2026-12-04T10:45:00.000Z',
          lastOutboundAt: '2026-12-04T10:45:00.000Z',
        }),
        notContactedAfterHours: 24,
        now: NOW,
      }),
    ).toEqual({ firstResponseMinutes: 45 });
  });

  it('never overwrites a recorded first response', () => {
    expect(
      computePersonContactUpdate({
        person: person({
          lastContactAt: '2026-12-04T11:50:00.000Z',
          lastOutboundAt: '2026-12-04T11:50:00.000Z',
          firstResponseMinutes: 45,
        }),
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
});
