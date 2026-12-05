import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { NotificationExceptionCode } from 'src/engine/core-modules/notification/notification-exception-code.enum';
import { CustomException } from 'src/utils/custom-exception';

const getNotificationExceptionUserFriendlyMessage = (
  code: NotificationExceptionCode,
) => {
  switch (code) {
    case NotificationExceptionCode.INVALID_NOTIFICATION_INPUT:
      return msg`The notification is invalid.`;
    case NotificationExceptionCode.WORKSPACE_MEMBER_REQUIRED:
      return msg`Only workspace members can read their notifications.`;
    default:
      assertUnreachable(code);
  }
};

export class NotificationException extends CustomException<NotificationExceptionCode> {
  constructor(
    message: string,
    code: NotificationExceptionCode,
    { userFriendlyMessage }: { userFriendlyMessage?: MessageDescriptor } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ??
        getNotificationExceptionUserFriendlyMessage(code),
    });
  }
}
