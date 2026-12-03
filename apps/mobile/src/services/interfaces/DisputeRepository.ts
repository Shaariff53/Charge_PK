import type { DisputeBody, ListingReportBody, SupportRequestBody, SupportRequestDto } from '@charge-pk/shared';
import type { DisputeReport } from '@/types';

export interface IDisputeRepository {
  createDispute(report: DisputeBody): Promise<DisputeReport>;
  getDisputes(): Promise<DisputeReport[]>;
  /** Report a listing itself (no booking needed). */
  reportListing(chargerId: string, report: ListingReportBody): Promise<void>;
  /** A message to the support team (any topic, including account deletion). */
  contactSupport(request: SupportRequestBody): Promise<SupportRequestDto>;
}
