import { describe, expect, it } from 'vitest';

import { DEFAULT_REMINDER_MINUTES_BY_TASK_TYPE } from 'src/constants/reminder-settings';
import { computeDefaultReminderOnCreate } from 'src/utils/compute-default-reminder';

const reminderMinutesByTaskType = DEFAULT_REMINDER_MINUTES_BY_TASK_TYPE;

describe('computeDefaultReminderOnCreate', () => {
  it('gives a new task the default offset of its type', () => {
    expect(
      computeDefaultReminderOnCreate({
        task: { taskType: 'MEETING', reminderMinutesBefore: null },
        reminderMinutesByTaskType,
      }),
    ).toEqual({ reminderMinutesBefore: 30 });

    expect(
      computeDefaultReminderOnCreate({
        task: { taskType: 'SITE_VISIT' },
        reminderMinutesByTaskType,
      }),
    ).toEqual({ reminderMinutesBefore: 60 });
  });

  it('keeps a reminder the creator already set, including zero', () => {
    expect(
      computeDefaultReminderOnCreate({
        task: { taskType: 'CALL', reminderMinutesBefore: 5 },
        reminderMinutesByTaskType,
      }),
    ).toBeNull();

    expect(
      computeDefaultReminderOnCreate({
        task: { taskType: 'CALL', reminderMinutesBefore: 0 },
        reminderMinutesByTaskType,
      }),
    ).toBeNull();
  });

  it('leaves the task alone when its type has no default', () => {
    expect(
      computeDefaultReminderOnCreate({
        task: { taskType: 'TO_DO', reminderMinutesBefore: null },
        reminderMinutesByTaskType,
      }),
    ).toBeNull();
  });

  it('leaves the task alone when it has no known type', () => {
    expect(
      computeDefaultReminderOnCreate({
        task: { taskType: null },
        reminderMinutesByTaskType,
      }),
    ).toBeNull();

    expect(
      computeDefaultReminderOnCreate({
        task: { taskType: 'LUNCH' },
        reminderMinutesByTaskType,
      }),
    ).toBeNull();
  });

  it('uses the offsets the installer configured', () => {
    expect(
      computeDefaultReminderOnCreate({
        task: { taskType: 'TO_DO' },
        reminderMinutesByTaskType: { ...reminderMinutesByTaskType, TO_DO: 10 },
      }),
    ).toEqual({ reminderMinutesBefore: 10 });
  });
});
