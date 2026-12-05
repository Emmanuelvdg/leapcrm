import { describe, expect, it } from 'vitest';

import { type ActivityRecord } from 'src/utils/activity-record';
import { chunkIds, mergeActivities } from 'src/utils/merge-activities';

const activity = (
  id: string,
  occurredAt: string | null,
  overrides: Partial<ActivityRecord> = {},
): ActivityRecord => ({
  id,
  name: `Activity ${id}`,
  activityType: 'CALL',
  outcome: null,
  occurredAt,
  createdAt: '2026-01-01T00:00:00.000Z',
  durationMinutes: null,
  notes: null,
  owner: null,
  targetPersonId: null,
  targetPerson: null,
  targetCompanyId: null,
  targetOpportunityId: null,
  ...overrides,
});

describe('mergeActivities', () => {
  it('combines company and people activities newest first', () => {
    const companyActivities = [
      activity('company-call', '2026-12-02T10:00:00.000Z', {
        targetCompanyId: 'company-1',
      }),
    ];
    const peopleActivities = [
      activity('person-meeting', '2026-12-03T09:00:00.000Z', {
        targetPersonId: 'person-1',
      }),
      activity('person-call', '2026-11-30T09:00:00.000Z', {
        targetPersonId: 'person-2',
      }),
    ];

    expect(
      mergeActivities([companyActivities, peopleActivities], 10).map(
        (merged) => merged.id,
      ),
    ).toEqual(['person-meeting', 'company-call', 'person-call']);
  });

  it('lists an activity found in several source lists once', () => {
    const shared = activity('shared', '2026-12-01T09:00:00.000Z');

    expect(mergeActivities([[shared], [shared]], 10)).toHaveLength(1);
  });

  it('keeps only the newest activities up to the limit', () => {
    const activities = [
      activity('oldest', '2026-12-01T09:00:00.000Z'),
      activity('newest', '2026-12-03T09:00:00.000Z'),
      activity('middle', '2026-12-02T09:00:00.000Z'),
    ];

    expect(mergeActivities([activities], 2).map((merged) => merged.id)).toEqual(
      ['newest', 'middle'],
    );
  });

  it('ranks by occurred time only and puts activities without one last, like the server', () => {
    const activities = [
      activity('undated', null, { createdAt: null }),
      activity('created-only', null, {
        createdAt: '2026-12-09T09:00:00.000Z',
      }),
      activity('dated', '2026-12-01T09:00:00.000Z'),
    ];

    expect(
      mergeActivities([activities], 10).map((merged) => merged.id),
    ).toEqual(['dated', 'created-only', 'undated']);
  });
});

describe('chunkIds', () => {
  it('splits ids into chunks of at most the given size', () => {
    expect(chunkIds(['a', 'b', 'c', 'd', 'e'], 2)).toEqual([
      ['a', 'b'],
      ['c', 'd'],
      ['e'],
    ]);
  });

  it('returns no chunks for no ids', () => {
    expect(chunkIds([], 100)).toEqual([]);
  });
});
