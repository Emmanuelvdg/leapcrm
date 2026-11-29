import { describe, expect, it } from 'vitest';

import {
  isTaskType,
  readReminderMinutesByTaskType,
} from 'src/utils/reminder-settings';

const readFrom =
  (variables: Record<string, string>) =>
  (name: string): string | undefined =>
    variables[name];

describe('readReminderMinutesByTaskType', () => {
  it('falls back to the built-in defaults when no variable is passed', () => {
    expect(readReminderMinutesByTaskType(readFrom({}))).toEqual({
      CALL: 15,
      MEETING: 30,
      FOLLOW_UP: 15,
      SITE_VISIT: 60,
      TO_DO: null,
    });
  });

  it('reads configured offsets and rounds them to whole minutes', () => {
    const minutes = readReminderMinutesByTaskType(
      readFrom({
        CALL_REMINDER_MINUTES_BEFORE: ' 5 ',
        MEETING_REMINDER_MINUTES_BEFORE: '45.4',
        TO_DO_REMINDER_MINUTES_BEFORE: '0',
      }),
    );

    expect(minutes.CALL).toBe(5);
    expect(minutes.MEETING).toBe(45);
    expect(minutes.TO_DO).toBe(0);
  });

  it('treats an emptied or invalid variable as no default reminder', () => {
    const minutes = readReminderMinutesByTaskType(
      readFrom({
        CALL_REMINDER_MINUTES_BEFORE: '',
        MEETING_REMINDER_MINUTES_BEFORE: 'soon',
        SITE_VISIT_REMINDER_MINUTES_BEFORE: '-10',
      }),
    );

    expect(minutes.CALL).toBeNull();
    expect(minutes.MEETING).toBeNull();
    expect(minutes.SITE_VISIT).toBeNull();
    expect(minutes.FOLLOW_UP).toBe(15);
  });
});

describe('isTaskType', () => {
  it('accepts only the five task types', () => {
    expect(isTaskType('FOLLOW_UP')).toBe(true);
    expect(isTaskType('follow_up')).toBe(false);
    expect(isTaskType(null)).toBe(false);
  });
});
