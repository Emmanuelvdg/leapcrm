import { type NotificationDTO } from 'src/engine/core-modules/notification/dtos/notification.dto';
import { type NotificationEntity } from 'src/engine/core-modules/notification/entities/notification.entity';

export const toNotificationDTO = (
  notification: NotificationEntity,
): NotificationDTO => ({
  id: notification.id,
  recipientWorkspaceMemberId: notification.recipientWorkspaceMemberId,
  title: notification.title,
  body: notification.body,
  link: notification.link,
  source: notification.source,
  readAt: notification.readAt,
  createdAt: notification.createdAt,
});
