import type { ChatMessage } from '@/types';

export interface IChatRepository {
  getMessages(bookingId: string): Promise<ChatMessage[]>;
  sendMessage(bookingId: string, text: string): Promise<ChatMessage>;
  markAsRead(bookingId: string): Promise<void>;
}
