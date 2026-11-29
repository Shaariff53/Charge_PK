import { ChatMessage, UserRole } from '@/types';
import { IChatRepository } from '../interfaces/ChatRepository';

export class MockChatRepository implements IChatRepository {
  private messages: Record<string, ChatMessage[]> = {
    'bk-101': [
      {
        id: 'msg-1',
        bookingId: 'bk-101',
        senderId: 'host-101',
        senderName: 'Hamza Khan (Host)',
        senderRole: 'host',
        text: 'Assalam-o-Alaikum Hamza bhai! Gate code is #PK-8942. Security at Sector C gate has your car plate LEA-24-9102 registered.',
        createdAt: '2026-11-17T13:45:00.000Z',
        isRead: true,
      },
      {
        id: 'msg-2',
        bookingId: 'bk-101',
        senderId: 'usr-901',
        senderName: 'Hamza Khan (Driver)',
        senderRole: 'driver',
        text: 'Walaikum Assalam! Great, arriving in about 15 minutes. Is the 22kW Type 2 cable attached or should I use my own?',
        createdAt: '2026-11-17T13:48:00.000Z',
        isRead: true,
      },
      {
        id: 'msg-3',
        bookingId: 'bk-101',
        senderId: 'host-101',
        senderName: 'Hamza Khan (Host)',
        senderRole: 'host',
        text: '7-meter Type 2 cable is mounted right on the left wall of the porch. Solar generation is currently peak at 14kW!',
        createdAt: '2026-11-17T13:50:00.000Z',
        isRead: true,
      },
    ],
  };

  async getMessages(bookingId: string): Promise<ChatMessage[]> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return [...(this.messages[bookingId] || [])];
  }

  async sendMessage(
    bookingId: string,
    senderId: string,
    senderName: string,
    senderRole: UserRole,
    text: string
  ): Promise<ChatMessage> {
    await new Promise((resolve) => setTimeout(resolve, 250));
    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      bookingId,
      senderId,
      senderName,
      senderRole,
      text,
      createdAt: new Date().toISOString(),
      isRead: false,
    };

    if (!this.messages[bookingId]) {
      this.messages[bookingId] = [];
    }
    this.messages[bookingId].push(newMsg);
    return newMsg;
  }

  async markAsRead(bookingId: string, userId: string): Promise<void> {
    const list = this.messages[bookingId];
    if (list) {
      list.forEach((m) => {
        if (m.senderId !== userId) {
          m.isRead = true;
        }
      });
    }
  }
}
