import { Command, CommandRunner } from 'nest-commander';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { NOTIFICATION_CLEANUP_CRON_PATTERN } from 'src/engine/core-modules/notification/constants/notification-cleanup-cron-pattern.constant';
import { NotificationCleanupCronJob } from 'src/engine/core-modules/notification/crons/jobs/notification-cleanup.cron.job';

@Command({
  name: 'cron:notification:cleanup',
  description:
    'Starts a daily cron job that deletes notifications older than the retention period',
})
export class NotificationCleanupCronCommand extends CommandRunner {
  constructor(
    @InjectMessageQueue(MessageQueue.cronQueue)
    private readonly messageQueueService: MessageQueueService,
  ) {
    super();
  }

  async run(): Promise<void> {
    await this.messageQueueService.addCron<undefined>({
      jobName: NotificationCleanupCronJob.name,
      data: undefined,
      options: {
        repeat: {
          pattern: NOTIFICATION_CLEANUP_CRON_PATTERN,
        },
      },
    });
  }
}
