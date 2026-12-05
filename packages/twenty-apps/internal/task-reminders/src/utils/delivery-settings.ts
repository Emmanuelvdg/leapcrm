import {
  DEFAULT_DIGEST_HOUR,
  DEFAULT_TIME_ZONE,
  DEFAULT_TIME_ZONE_VARIABLE_NAME,
  DIGEST_HOUR_VARIABLE_NAME,
  REMINDER_FROM_ADDRESS_VARIABLE_NAME,
} from 'src/constants/reminder-delivery';

export type DeliverySettings = {
  // Null when no sender is configured: nothing is sent and nothing is marked
  // as sent, so reminders start once an admin sets it.
  fromAddress: string | null;
  digestHour: number;
  defaultTimeZone: string;
};

const EMAIL_ADDRESS_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const parseDigestHour = (value: string | undefined): number => {
  const hour = Number((value ?? '').trim());

  return (value ?? '').trim() !== '' &&
    Number.isInteger(hour) &&
    hour >= 0 &&
    hour <= 23
    ? hour
    : DEFAULT_DIGEST_HOUR;
};

export const readDeliverySettings = (
  read: (name: string) => string | undefined,
): DeliverySettings => {
  const fromAddress = (read(REMINDER_FROM_ADDRESS_VARIABLE_NAME) ?? '').trim();
  const defaultTimeZone = (read(DEFAULT_TIME_ZONE_VARIABLE_NAME) ?? '').trim();

  return {
    fromAddress: EMAIL_ADDRESS_PATTERN.test(fromAddress) ? fromAddress : null,
    digestHour: parseDigestHour(read(DIGEST_HOUR_VARIABLE_NAME)),
    defaultTimeZone: defaultTimeZone || DEFAULT_TIME_ZONE,
  };
};
