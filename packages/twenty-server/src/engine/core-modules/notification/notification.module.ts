import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WorkspaceDomainsModule } from 'src/engine/core-modules/domain/workspace-domains/workspace-domains.module';
import { EmailModule } from 'src/engine/core-modules/email/email.module';
import { NotificationCleanupCronCommand } from 'src/engine/core-modules/notification/crons/commands/notification-cleanup.cron.command';
import { NotificationCleanupCronJob } from 'src/engine/core-modules/notification/crons/jobs/notification-cleanup.cron.job';
import { NotificationEntity } from 'src/engine/core-modules/notification/entities/notification.entity';
import { NotificationGraphqlApiExceptionInterceptor } from 'src/engine/core-modules/notification/interceptors/notification-graphql-api-exception.interceptor';
import { NotificationResolver } from 'src/engine/core-modules/notification/notification.resolver';
import { NotificationService } from 'src/engine/core-modules/notification/services/notification.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([NotificationEntity, WorkspaceEntity]),
    EmailModule,
    WorkspaceDomainsModule,
  ],
  providers: [
    NotificationService,
    NotificationResolver,
    NotificationGraphqlApiExceptionInterceptor,
    NotificationCleanupCronJob,
    NotificationCleanupCronCommand,
    provideWorkspaceScopedRepository(NotificationEntity),
  ],
  exports: [NotificationService, NotificationCleanupCronCommand],
})
export class NotificationModule {}
