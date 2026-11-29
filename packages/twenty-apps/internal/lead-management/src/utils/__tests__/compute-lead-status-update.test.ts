import { describe, expect, it } from 'vitest';

import {
  computeLeadStatusUpdateOnCreate,
  computeLeadStatusUpdateOnUpdate,
} from 'src/utils/compute-lead-status-update';

const NOW = new Date('2026-11-29T10:00:00.000Z');

describe('computeLeadStatusUpdateOnCreate', () => {
  it('gives a person created by the lead-capture form the status New', () => {
    expect(
      computeLeadStatusUpdateOnCreate({
        person: {
          id: 'person-1',
          leadStatus: null,
          createdBy: { source: 'APPLICATION' },
        },
        now: NOW,
      }),
    ).toEqual({
      leadStatus: 'NEW',
      leadStatusChangedAt: '2026-11-29T10:00:00.000Z',
    });
  });

  it('gives a manually created person without a status the status New', () => {
    expect(
      computeLeadStatusUpdateOnCreate({
        person: { leadStatus: null, createdBy: { source: 'MANUAL' } },
        now: NOW,
      })?.leadStatus,
    ).toBe('NEW');
  });

  it.each(['EMAIL', 'CALENDAR'])(
    'leaves people auto-created by %s sync without a status',
    (source) => {
      expect(
        computeLeadStatusUpdateOnCreate({
          person: { leadStatus: null, createdBy: { source } },
          now: NOW,
        }),
      ).toBeNull();
    },
  );

  it('keeps a status set at creation and only starts the clock', () => {
    expect(
      computeLeadStatusUpdateOnCreate({
        person: { leadStatus: 'QUALIFIED', leadStatusChangedAt: null },
        now: NOW,
      }),
    ).toEqual({ leadStatusChangedAt: '2026-11-29T10:00:00.000Z' });
  });

  it('does nothing when status and change date are both already set', () => {
    expect(
      computeLeadStatusUpdateOnCreate({
        person: {
          leadStatus: 'CONTACTED',
          leadStatusChangedAt: '2026-11-01T00:00:00.000Z',
        },
        now: NOW,
      }),
    ).toBeNull();
  });
});

describe('computeLeadStatusUpdateOnUpdate', () => {
  it('stamps the change date when the status changes', () => {
    expect(
      computeLeadStatusUpdateOnUpdate({
        before: { leadStatus: 'NEW' },
        after: { leadStatus: 'CONTACTED' },
        now: NOW,
      }),
    ).toEqual({ leadStatusChangedAt: '2026-11-29T10:00:00.000Z' });
  });

  it('stamps the change date when the status is cleared', () => {
    expect(
      computeLeadStatusUpdateOnUpdate({
        before: { leadStatus: 'NURTURE' },
        after: { leadStatus: null },
        now: NOW,
      }),
    ).not.toBeNull();
  });

  it('does nothing when the status did not change', () => {
    expect(
      computeLeadStatusUpdateOnUpdate({
        before: { leadStatus: 'QUALIFIED' },
        after: { leadStatus: 'QUALIFIED' },
        now: NOW,
      }),
    ).toBeNull();
  });

  it('treats a missing and an empty status as the same', () => {
    expect(
      computeLeadStatusUpdateOnUpdate({
        before: undefined,
        after: { leadStatus: null },
        now: NOW,
      }),
    ).toBeNull();
  });
});
