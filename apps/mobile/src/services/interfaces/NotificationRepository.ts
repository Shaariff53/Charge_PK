import type { NotificationDto } from '@charge-pk/shared';

export interface INotificationRepository {
  list(): Promise<{ notifications: NotificationDto[]; unread: number }>;
  /** Mark these (or, with no ids, all) as read. */
  markRead(ids?: string[]): Promise<void>;
}
