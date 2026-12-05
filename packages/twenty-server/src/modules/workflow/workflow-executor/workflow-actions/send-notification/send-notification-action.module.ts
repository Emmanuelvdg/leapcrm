import { Module } from '@nestjs/common';

import { NotificationModule } from 'src/engine/core-modules/notification/notification.module';
import { UserRoleModule } from 'src/engine/metadata-modules/user-role/user-role.module';
import { SendNotificationWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/send-notification/send-notification.workflow-action';

@Module({
  imports: [NotificationModule, UserRoleModule],
  providers: [SendNotificationWorkflowAction],
  exports: [SendNotificationWorkflowAction],
})
export class SendNotificationActionModule {}
