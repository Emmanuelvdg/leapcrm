import { describe, expect, it } from 'vitest';

import {
  buildDigestEmail,
  buildReminderEmail,
} from 'src/utils/build-task-emails';
import {
  type ReminderTaskNode,
  type WorkspaceMemberNode,
} from 'src/utils/task-records';

const RECIPIENT: WorkspaceMemberNode = {
  id: 'member-1',
  name: { firstName: 'Asha', lastName: 'Rao' },
  userEmail: 'asha@example.com',
  locale: 'en-US',
};

const TASK: ReminderTaskNode = {
  id: 'task-1',
  title: 'Call <Mehta> & family',
  dueAt: '2026-12-05T10:30:00.000Z',
  status: 'TODO',
  taskType: 'CALL',
  reminderMinutesBefore: 15,
  assigneeId: 'member-1',
  taskTargets: {
    edges: [
      {
        node: {
          targetPerson: {
            id: 'person-1',
            name: { firstName: 'Vikram', lastName: 'Mehta' },
          },
        },
      },
      { node: { targetCompany: { id: 'company-1', name: 'Mehta Homes' } } },
    ],
  },
};

describe('buildReminderEmail', () => {
  const email = buildReminderEmail({
    task: TASK,
    recipient: RECIPIENT,
    timeZone: 'Asia/Kolkata',
    baseUrl: 'https://acme.clicksy.ai',
  });

  it('names the task and its due time in the rep time zone', () => {
    expect(email.subject).toContain('Call <Mehta> & family');
    expect(email.subject).toMatch(/4:00\s?PM/);
    expect(email.text).toContain('Type: Call');
  });

  it('lists the linked records and links to the task', () => {
    expect(email.text).toContain('Linked to: Vikram Mehta, Mehta Homes');
    expect(email.text).toContain(
      'Open the task: https://acme.clicksy.ai/object/task/task-1',
    );
    expect(email.html).toContain(
      'href="https://acme.clicksy.ai/object/task/task-1"',
    );
  });

  it('escapes record values in the HTML body', () => {
    expect(email.html).toContain('Call &lt;Mehta&gt; &amp; family');
    expect(email.html).not.toContain('<Mehta>');
  });

  it('leaves the link out when the workspace URL is unknown', () => {
    const withoutLink = buildReminderEmail({
      task: TASK,
      recipient: RECIPIENT,
      timeZone: 'UTC',
      baseUrl: null,
    });

    expect(withoutLink.text).not.toContain('Open the task');
  });

  it('labels the due time with its time zone so a UTC time is not misread', () => {
    const inUtc = buildReminderEmail({
      task: TASK,
      recipient: RECIPIENT,
      timeZone: 'UTC',
      baseUrl: null,
    });

    expect(inUtc.subject).toMatch(/10:30\s?AM UTC/);
    expect(inUtc.text).toContain('Time zone: UTC');
    expect(email.text).toContain('Time zone: Asia/Kolkata');
  });
});

describe('buildDigestEmail', () => {
  const overdue = Array.from({ length: 27 }, (_, index) => ({
    ...TASK,
    id: `overdue-${index}`,
    title: `Overdue ${index}`,
    dueAt: '2026-12-01T10:00:00.000Z',
  }));

  const email = buildDigestEmail({
    sections: { overdue, dueToday: [TASK] },
    recipient: RECIPIENT,
    timeZone: 'Asia/Kolkata',
    baseUrl: 'https://acme.clicksy.ai',
    preferenceUrl: 'https://acme.clicksy.ai/s/task-reminders/digest-preference',
  });

  it('summarizes and lists both sections with links', () => {
    expect(email.subject).toBe('Your tasks today: 1 due today, 27 overdue');
    expect(email.text).toContain('Overdue (27)');
    expect(email.text).toContain('Due today (1)');
    expect(email.text).toContain('https://acme.clicksy.ai/object/task/task-1');
  });

  it('caps a long section and points to the views for the rest', () => {
    expect(email.text).toContain('...and 2 more in the Agenda views.');
    expect(email.text).not.toContain('Overdue 26');
  });

  it('says which time zone the times are in', () => {
    expect(email.text).toContain('Times are in Asia/Kolkata.');
    expect(email.html).toContain('Times are in Asia/Kolkata.');
  });

  it('carries the link to stop the digest', () => {
    expect(email.text).toContain(
      'Stop these daily emails: https://acme.clicksy.ai/s/task-reminders/digest-preference',
    );
  });
});
