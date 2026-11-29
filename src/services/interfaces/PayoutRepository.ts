import { PayoutSummary, PayoutAccount, PayoutRecord } from '@/types';

export interface IPayoutRepository {
  getPayoutSummary(hostId: string): Promise<PayoutSummary>;
  updatePayoutAccount(hostId: string, account: PayoutAccount): Promise<PayoutAccount>;
  requestPayout(hostId: string, amountPaisa: number): Promise<PayoutRecord>;
}
