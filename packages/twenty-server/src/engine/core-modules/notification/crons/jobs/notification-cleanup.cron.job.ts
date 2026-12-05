import { Injectable, Logger } from '@nestjs/common';

import { SentryCronMonitor } from 'src/engine/core-modules/cron/sentry-cron-monitor.decorator';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { NOTIFICATION_CLEANUP_CRON_PATTERN } from 'src/engine/core-modules/notification/constants/notification-cleanup-cron-pattern.constant';
import { NOTIFICATION_RETENTION_DAYS } from 'src/engine/core-modules/notification/constants/notification-retention-days.constant';
import { NotificationEntity } from 'src/engine/core-modules/notification/entities/notification.entity';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

const DELETE_BATCH_SIZE = 10000;

@Injectable()
@Processor(MessageQueue.cronQueue)
export class NotificationCleanupCronJob {
  private readonly logger = new Logger(NotificationCleanupCronJob.name);

  constructor(
    @InjectWorkspaceScopedRepository(NotificationEntity)
    private readonly notificationRepository: WorkspaceScopedRepository<NotificationEntity>,
  ) {}

  @Process(NotificationCleanupCronJob.name)
  @SentryCronMonitor(
    NotificationCleanupCronJob.name,
    NOTIFICATION_CLEANUP_CRON_PATTERN,
  )
  async handle(): Promise<void> {
    const threshold = new Date(
      Date.now() - NOTIFICATION_RETENTION_DAYS * 24 * 60 * 60 * 1000,
    );

    let totalDeleted = 0;
    let affected = 0;

    // Retention applies to every workspace at once, hence the unscoped
    // query builder instead of the workspace-scoped helpers.
    do {
      affected = await this.notificationRepository
        .createQueryBuilder()
        .delete()
        .where(
          `"id" IN (
            SELECT "id" FROM "core"."notification"
            WHERE "createdAt" < :threshold
            LIMIT :batchSize
          )`,
          { threshold, batchSize: DELETE_BATCH_SIZE },
        )
        .execute()
        .then((result) => result.affected ?? 0);

      totalDeleted += affected;
    } while (affected === DELETE_BATCH_SIZE);

    if (totalDeleted > 0) {
      this.logger.log(
        `Deleted ${totalDeleted} notifications older than ${NOTIFICATION_RETENTION_DAYS} days`,
      );
    }
  }
}
