import { type CoreApiClient } from 'twenty-client-sdk/core';
import { describe, expect, it } from 'vitest';

import { type ActivityRecord } from 'src/utils/activity-record';
import {
  fetchActivitiesForRecord,
  fetchCompanyPersonIds,
} from 'src/utils/activity-records';

type FilterCondition = { eq?: string; in?: string[] };

const activity = (
  id: string,
  occurredAt: string,
  target: Partial<ActivityRecord>,
): ActivityRecord => ({
  id,
  name: id,
  activityType: 'CALL',
  outcome: null,
  occurredAt,
  createdAt: occurredAt,
  durationMinutes: null,
  notes: null,
  owner: null,
  targetPersonId: null,
  targetPerson: null,
  targetCompanyId: null,
  targetOpportunityId: null,
  ...target,
});

const matches = (value: string | null, condition: FilterCondition) =>
  value !== null &&
  (condition.eq !== undefined
    ? value === condition.eq
    : (condition.in ?? []).includes(value));

// Answers the people and salesActivities queries the way the API filters them.
const createFakeClient = (
  people: { id: string; companyId: string }[],
  activities: ActivityRecord[],
) => {
  const queries: string[] = [];

  const query = async (
    request: Record<
      string,
      { __args: { filter: Record<string, FilterCondition> } }
    >,
  ) => {
    const [collectionName] = Object.keys(request);
    const filter = request[collectionName].__args.filter;

    queries.push(`${collectionName} ${JSON.stringify(filter)}`);

    if (collectionName === 'people') {
      return {
        people: {
          edges: people
            .filter((person) => matches(person.companyId, filter.companyId))
            .map((person) => ({ node: { id: person.id } })),
          pageInfo: { hasNextPage: false, endCursor: null },
        },
      };
    }

    const [[column, condition]] = Object.entries(filter);

    return {
      salesActivities: {
        edges: activities
          .filter((candidate) =>
            matches(
              candidate[column as keyof ActivityRecord] as string | null,
              condition,
            ),
          )
          .map((node) => ({ node })),
      },
    };
  };

  return { client: { query } as unknown as CoreApiClient, queries };
};

const people = [
  { id: 'person-1', companyId: 'acme' },
  { id: 'person-2', companyId: 'acme' },
  { id: 'person-3', companyId: 'globex' },
];

const activities = [
  activity('acme-visit', '2026-12-01T10:00:00.000Z', {
    targetCompanyId: 'acme',
  }),
  activity('person-1-call', '2026-12-03T10:00:00.000Z', {
    targetPersonId: 'person-1',
  }),
  activity('person-2-demo', '2026-11-28T10:00:00.000Z', {
    targetPersonId: 'person-2',
  }),
  activity('person-3-call', '2026-12-02T10:00:00.000Z', {
    targetPersonId: 'person-3',
  }),
  activity('deal-meeting', '2026-12-02T12:00:00.000Z', {
    targetOpportunityId: 'deal-1',
  }),
];

describe('fetchActivitiesForRecord', () => {
  it('lists a company with the activities on its people, newest first', async () => {
    const { client } = createFakeClient(people, activities);

    const result = await fetchActivitiesForRecord(client, 'company', 'acme');

    expect(result.map((found) => found.id)).toEqual([
      'person-1-call',
      'acme-visit',
      'person-2-demo',
    ]);
  });

  it('queries only the company activities when it has no people', async () => {
    const { client, queries } = createFakeClient(people, activities);

    const result = await fetchActivitiesForRecord(client, 'company', 'initech');

    expect(result).toEqual([]);
    expect(
      queries.filter((query) => query.startsWith('salesActivities')),
    ).toHaveLength(1);
  });

  it('lists only the activities on the person itself', async () => {
    const { client, queries } = createFakeClient(people, activities);

    const result = await fetchActivitiesForRecord(client, 'person', 'person-1');

    expect(result.map((found) => found.id)).toEqual(['person-1-call']);
    expect(queries.some((query) => query.startsWith('people'))).toBe(false);
  });

  it('lists the activities on a deal by its own target column', async () => {
    const { client } = createFakeClient(people, activities);

    const result = await fetchActivitiesForRecord(
      client,
      'opportunity',
      'deal-1',
    );

    expect(result.map((found) => found.id)).toEqual(['deal-meeting']);
  });
});

describe('fetchCompanyPersonIds', () => {
  it('follows the cursor until the last page', async () => {
    const pages = [
      { ids: ['person-1'], hasNextPage: true, endCursor: 'cursor-1' },
      { ids: ['person-2'], hasNextPage: false, endCursor: 'cursor-2' },
    ];
    const afterCursors: (string | undefined)[] = [];
    const query = async (request: {
      people: { __args: { after?: string } };
    }) => {
      afterCursors.push(request.people.__args.after);
      const page = pages[afterCursors.length - 1];

      return {
        people: {
          edges: page.ids.map((id) => ({ node: { id } })),
          pageInfo: {
            hasNextPage: page.hasNextPage,
            endCursor: page.endCursor,
          },
        },
      };
    };

    const personIds = await fetchCompanyPersonIds(
      { query } as unknown as CoreApiClient,
      'acme',
    );

    expect(personIds).toEqual(['person-1', 'person-2']);
    expect(afterCursors).toEqual([undefined, 'cursor-1']);
  });

  it('stops when a page claims more but has no end cursor', async () => {
    let queryCount = 0;
    const query = async () => {
      queryCount += 1;

      if (queryCount > 2) {
        throw new Error('Kept paging without a cursor');
      }

      return {
        people: {
          edges: [{ node: { id: 'person-1' } }],
          pageInfo: { hasNextPage: true, endCursor: null },
        },
      };
    };

    const personIds = await fetchCompanyPersonIds(
      { query } as unknown as CoreApiClient,
      'acme',
    );

    expect(personIds).toEqual(['person-1']);
    expect(queryCount).toBe(1);
  });
});
