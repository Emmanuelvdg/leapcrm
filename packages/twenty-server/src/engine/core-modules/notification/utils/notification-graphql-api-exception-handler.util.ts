import { assertUnreachable } from 'twenty-shared/utils';

import { NotificationExceptionCode } from 'src/engine/core-modules/notification/notification-exception-code.enum';
import { NotificationException } from 'src/engine/core-modules/notification/notification.exception';
import {
  ForbiddenError,
  UserInputError,
} from 'src/engine/core-modules/graphql/utils/graphql-errors.util';

export const notificationGraphqlApiExceptionHandler = (error: Error) => {
  if (error instanceof NotificationException) {
    const code = error.code;

    switch (code) {
      case NotificationExceptionCode.INVALID_NOTIFICATION_INPUT:
        throw new UserInputError(error);
      case NotificationExceptionCode.WORKSPACE_MEMBER_REQUIRED:
        throw new ForbiddenError(error);
      default: {
        return assertUnreachable(code);
      }
    }
  }

  throw error;
};
