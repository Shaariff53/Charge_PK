import { DisputeReport } from '@/types';
import { CONTACT } from '@/config/contact';
import { IDisputeRepository } from '../interfaces/DisputeRepository';

export class MockDisputeRepository implements IDisputeRepository {
  private disputes: DisputeReport[] = [
    {
      id: 'DISP-PK-8910',
      bookingId: 'bk-104',
      chargerId: 'charger-1',
      reportedByUserId: 'usr-901',
      reason: 'ice_blocking_bay',
      description: 'A petrol SUV was parked in front of the charger socket without host on site.',
      photos: ['https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=400'],
      contactPhone: CONTACT.helplineDisplay,
      status: 'resolved',
      resolutionNote: 'Full refund credited via Raast. Host was notified to mark parking clearer.',
      createdAt: '2026-11-10T14:00:00.000Z',
    },
  ];

  async createDispute(
    report: Omit<DisputeReport, 'id' | 'status' | 'createdAt'>
  ): Promise<DisputeReport> {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const newDispute: DisputeReport = {
      ...report,
      id: `DISP-PK-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'submitted',
      createdAt: new Date().toISOString(),
    };
    this.disputes.unshift(newDispute);
    return newDispute;
  }

  async getDisputes(userId: string): Promise<DisputeReport[]> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return this.disputes.filter((d) => d.reportedByUserId === userId);
  }
}
