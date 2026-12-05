import { describe, expect, it } from 'vitest';

import { DEFAULT_REMINDER_MINUTES_BY_TASK_TYPE } from 'src/constants/reminder-settings';
import {
  computeDefaultReminderOnCreate,
  computeDefaultReminderOnTypeChange,
} from 'src/utils/compute-default-reminder';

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

describe('computeDefaultReminderOnTypeChange', () => {
  it('gives a task saved as a to-do the default of the type picked afterwards', () => {
    expect(
      computeDefaultReminderOnTypeChange({
        before: { taskType: 'TO_DO', reminderMinutesBefore: null },
        after: { taskType: 'MEETING', reminderMinutesBefore: null },
        reminderMinutesByTaskType,
      }),
    ).toEqual({ reminderMinutesBefore: 30 });
  });

  it('moves a reminder that still holds the old type default to the new default', () => {
    expect(
      computeDefaultReminderOnTypeChange({
        before: { taskType: 'CALL', reminderMinutesBefore: 15 },
        after: { taskType: 'SITE_VISIT', reminderMinutesBefore: 15 },
        reminderMinutesByTaskType,
      }),
    ).toEqual({ reminderMinutesBefore: 60 });

    expect(
      computeDefaultReminderOnTypeChange({
        before: { taskType: 'MEETING', reminderMinutesBefore: 30 },
        after: { taskType: 'TO_DO', reminderMinutesBefore: 30 },
        reminderMinutesByTaskType,
      }),
    ).toEqual({ reminderMinutesBefore: null });
  });

  it('keeps a reminder the rep set, including zero', () => {
    expect(
      computeDefaultReminderOnTypeChange({
        before: { taskType: 'CALL', reminderMinutesBefore: 45 },
        after: { taskType: 'MEETING', reminderMinutesBefore: 45 },
        reminderMinutesByTaskType,
      }),
    ).toBeNull();

    expect(
      computeDefaultReminderOnTypeChange({
        before: { taskType: 'TO_DO', reminderMinutesBefore: 0 },
        after: { taskType: 'MEETING', reminderMinutesBefore: 0 },
        reminderMinutesByTaskType,
      }),
    ).toBeNull();
  });

  it('keeps a reminder set in the same update as the type', () => {
    expect(
      computeDefaultReminderOnTypeChange({
        before: { taskType: 'TO_DO', reminderMinutesBefore: null },
        after: { taskType: 'MEETING', reminderMinutesBefore: 5 },
        reminderMinutesByTaskType,
      }),
    ).toBeNull();
  });

  it('does nothing when the type did not change or the new type has no default', () => {
    expect(
      computeDefaultReminderOnTypeChange({
        before: { taskType: 'MEETING', reminderMinutesBefore: null },
        after: { taskType: 'MEETING', reminderMinutesBefore: null },
        reminderMinutesByTaskType,
      }),
    ).toBeNull();

    expect(
      computeDefaultReminderOnTypeChange({
        before: { taskType: 'CALL', reminderMinutesBefore: null },
        after: { taskType: 'TO_DO', reminderMinutesBefore: null },
        reminderMinutesByTaskType,
      }),
    ).toBeNull();
  });
});
