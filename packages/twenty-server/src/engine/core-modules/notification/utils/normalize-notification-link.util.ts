import { isNonEmptyString } from '@sniptt/guards';
import { isSafeUrl } from 'twenty-shared/utils';

import { NotificationExceptionCode } from 'src/engine/core-modules/notification/notification-exception-code.enum';
import { NotificationException } from 'src/engine/core-modules/notification/notification.exception';

// The notification bell opens links on click, so script-capable schemes such
// as javascript: or data: are refused when the notification is created.
export const normalizeNotificationLink = (
  link: string | null | undefined,
): string | null => {
  const trimmedLink = link?.trim();

  if (!isNonEmptyString(trimmedLink)) {
    return null;
  }

  if (!isSafeUrl(trimmedLink)) {
    throw new NotificationException(
      `Notification link must be an in-app path or a safe URL, got "${trimmedLink}"`,
      NotificationExceptionCode.INVALID_NOTIFICATION_INPUT,
    );
  }

  return trimmedLink;
};
