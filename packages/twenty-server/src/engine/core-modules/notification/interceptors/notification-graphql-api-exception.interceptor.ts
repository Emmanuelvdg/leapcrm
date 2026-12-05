import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';

import { type Observable, catchError } from 'rxjs';

import { notificationGraphqlApiExceptionHandler } from 'src/engine/core-modules/notification/utils/notification-graphql-api-exception-handler.util';

@Injectable()
export class NotificationGraphqlApiExceptionInterceptor implements NestInterceptor {
  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    return next
      .handle()
      .pipe(catchError(notificationGraphqlApiExceptionHandler));
  }
}
