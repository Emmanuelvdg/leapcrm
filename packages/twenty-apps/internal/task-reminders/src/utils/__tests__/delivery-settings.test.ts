import { describe, expect, it } from 'vitest';

import { readDeliverySettings } from 'src/utils/delivery-settings';

const readFrom =
  (values: Record<string, string>) =>
  (name: string): string | undefined =>
    values[name];

describe('readDeliverySettings', () => {
  it('sends reminders and the digest when nothing is configured', () => {
    expect(readDeliverySettings(readFrom({}))).toEqual({
      isReminderEmailEnabled: true,
      isDailyDigestEnabled: true,
      digestHour: 8,
      defaultTimeZone: 'UTC',
    });
  });

  it('turns each email off on its own', () => {
    expect(
      readDeliverySettings(readFrom({ SEND_REMINDER_EMAILS: 'false' })),
    ).toMatchObject({
      isReminderEmailEnabled: false,
      isDailyDigestEnabled: true,
    });
    expect(
      readDeliverySettings(readFrom({ SEND_DAILY_DIGEST: ' FALSE ' })),
    ).toMatchObject({
      isReminderEmailEnabled: true,
      isDailyDigestEnabled: false,
    });
  });

  it('keeps sending for values that do not clearly turn it off', () => {
    expect(
      readDeliverySettings(
        readFrom({ SEND_REMINDER_EMAILS: 'true', SEND_DAILY_DIGEST: '' }),
      ),
    ).toMatchObject({
      isReminderEmailEnabled: true,
      isDailyDigestEnabled: true,
    });
  });

  it('reads the digest hour and default time zone', () => {
    expect(
      readDeliverySettings(
        readFrom({ DIGEST_HOUR: '7', DEFAULT_TIME_ZONE: ' Asia/Kolkata ' }),
      ),
    ).toMatchObject({ digestHour: 7, defaultTimeZone: 'Asia/Kolkata' });
    expect(
      readDeliverySettings(readFrom({ DIGEST_HOUR: '24' })).digestHour,
    ).toBe(8);
  });
});
