import {
  DEFAULT_DIGEST_HOUR,
  DEFAULT_TIME_ZONE,
  DEFAULT_TIME_ZONE_VARIABLE_NAME,
  DIGEST_HOUR_VARIABLE_NAME,
  SEND_DAILY_DIGEST_VARIABLE_NAME,
  SEND_REMINDER_EMAILS_VARIABLE_NAME,
} from 'src/constants/reminder-delivery';

export type DeliverySettings = {
  isReminderEmailEnabled: boolean;
  isDailyDigestEnabled: boolean;
  digestHour: number;
  defaultTimeZone: string;
};

const parseDigestHour = (value: string | undefined): number => {
  const hour = Number((value ?? '').trim());

  return (value ?? '').trim() !== '' &&
    Number.isInteger(hour) &&
    hour >= 0 &&
    hour <= 23
    ? hour
    : DEFAULT_DIGEST_HOUR;
};

// Sending is on unless an admin explicitly turns it off, so an empty or
// unreadable value keeps emails going.
const parseIsEnabled = (value: string | undefined): boolean =>
  !['false', '0', 'no', 'off'].includes((value ?? '').trim().toLowerCase());

export const readDeliverySettings = (
  read: (name: string) => string | undefined,
): DeliverySettings => {
  const defaultTimeZone = (read(DEFAULT_TIME_ZONE_VARIABLE_NAME) ?? '').trim();

  return {
    isReminderEmailEnabled: parseIsEnabled(
      read(SEND_REMINDER_EMAILS_VARIABLE_NAME),
    ),
    isDailyDigestEnabled: parseIsEnabled(read(SEND_DAILY_DIGEST_VARIABLE_NAME)),
    digestHour: parseDigestHour(read(DIGEST_HOUR_VARIABLE_NAME)),
    defaultTimeZone: defaultTimeZone || DEFAULT_TIME_ZONE,
  };
};
