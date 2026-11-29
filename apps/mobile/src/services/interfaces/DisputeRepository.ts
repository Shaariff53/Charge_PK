import { DisputeReport } from '@/types';

export interface IDisputeRepository {
  createDispute(
    report: Omit<DisputeReport, 'id' | 'status' | 'createdAt'>
  ): Promise<DisputeReport>;
  getDisputes(userId: string): Promise<DisputeReport[]>;
}
