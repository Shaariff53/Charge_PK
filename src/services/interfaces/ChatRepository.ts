import { ChatMessage, UserRole } from '@/types';

export interface IChatRepository {
  getMessages(bookingId: string): Promise<ChatMessage[]>;
  sendMessage(
    bookingId: string,
    senderId: string,
    senderName: string,
    senderRole: UserRole,
    text: string
  ): Promise<ChatMessage>;
  markAsRead(bookingId: string, userId: string): Promise<void>;
}
