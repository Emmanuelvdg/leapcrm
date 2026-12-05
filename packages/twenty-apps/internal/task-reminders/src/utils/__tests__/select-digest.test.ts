import { describe, expect, it } from 'vitest';

import {
  groupDigestTasks,
  selectDigestRecipients,
} from 'src/utils/select-digest';
import {
  type ReminderTaskNode,
  type WorkspaceMemberNode,
} from 'src/utils/task-records';

// 08:00 in Kolkata, 02:30 in London, 21:30 the day before in New York.
const NOW = new Date('2026-12-05T02:30:00.000Z');

const member = (
  overrides: Partial<WorkspaceMemberNode>,
): WorkspaceMemberNode => ({
  id: 'member-1',
  userEmail: 'asha@example.com',
  timeZone: 'Asia/Kolkata',
  taskDigestOptOut: false,
  ...overrides,
});

const select = (
  members: WorkspaceMemberNode[],
  sentDates: Record<string, string> = {},
  defaultTimeZone = 'UTC',
) =>
  selectDigestRecipients({
    members,
    sentDates,
    digestHour: 8,
    defaultTimeZone,
    now: NOW,
  }).map((recipient) => recipient.member.id);

describe('selectDigestRecipients', () => {
  it('picks reps whose digest hour it is in their own time zone', () => {
    expect(
      select([
        member({ id: 'kolkata' }),
        member({ id: 'new-york', timeZone: 'America/New_York' }),
        member({ id: 'london', timeZone: 'Europe/London' }),
      ]),
    ).toEqual(['kolkata']);
  });

  it('skips reps who opted out or have no email address', () => {
    expect(
      select([
        member({ id: 'opted-out', taskDigestOptOut: true }),
        member({ id: 'no-email', userEmail: '' }),
      ]),
    ).toEqual([]);
  });

  it('sends once per local day', () => {
    expect(select([member({})], { 'member-1': '2026-12-05' })).toEqual([]);
    expect(select([member({})], { 'member-1': '2026-12-04' })).toEqual([
      'member-1',
    ]);
  });

  it('catches up a missed digest for a few hours, not all day', () => {
    // 09:30 in Bangkok, 13:30 in Sydney.
    expect(select([member({ timeZone: 'Asia/Bangkok' })])).toEqual([
      'member-1',
    ]);
    expect(select([member({ timeZone: 'Australia/Sydney' })])).toEqual([]);
  });

  it('uses the workspace fallback for reps on the system time zone', () => {
    expect(
      select([member({ timeZone: 'system' })], {}, 'Asia/Kolkata'),
    ).toEqual(['member-1']);
    expect(select([member({ timeZone: 'system' })], {}, 'UTC')).toEqual([]);
  });
});

describe('groupDigestTasks', () => {
  const [recipient] = selectDigestRecipients({
    members: [member({})],
    sentDates: {},
    digestHour: 8,
    defaultTimeZone: 'UTC',
    now: NOW,
  });

  const task = (id: string, dueAt: string, assigneeId = 'member-1') =>
    ({
      id,
      title: id,
      dueAt,
      status: 'TODO',
      assigneeId,
    }) as ReminderTaskNode;

  it('splits the rep tasks into overdue and due before their local midnight', () => {
    const sections = groupDigestTasks({
      recipient,
      now: NOW,
      tasks: [
        task('later-today', '2026-12-05T12:00:00.000Z'),
        task('overdue', '2026-12-04T10:00:00.000Z'),
        // 23:59 in Kolkata.
        task('last-minute', '2026-12-05T18:29:00.000Z'),
        // 00:00 tomorrow in Kolkata.
        task('tomorrow', '2026-12-05T18:30:00.000Z'),
        task('someone-else', '2026-12-05T12:00:00.000Z', 'member-2'),
      ],
    });

    expect(sections.overdue.map(({ id }) => id)).toEqual(['overdue']);
    expect(sections.dueToday.map(({ id }) => id)).toEqual([
      'later-today',
      'last-minute',
    ]);
  });
});
