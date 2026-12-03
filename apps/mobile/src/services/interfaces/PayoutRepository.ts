import type { EarningsDto, PayoutAccountBody, PayoutAccountDto } from '@charge-pk/shared';

export interface IPayoutRepository {
  getEarnings(): Promise<EarningsDto>;
  updatePayoutAccount(account: PayoutAccountBody): Promise<PayoutAccountDto>;
  requestPayout(amountPaisa: number): Promise<EarningsDto>;
}
