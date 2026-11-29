import { PayoutSummary, PayoutAccount, PayoutRecord } from '@/types';
import { IPayoutRepository } from '../interfaces/PayoutRepository';

export class MockPayoutRepository implements IPayoutRepository {
  private payoutAccount: PayoutAccount = {
    method: 'raast',
    accountTitle: 'Hamza Khan',
    accountNumber: 'PK89MEZN00098765432101',
    bankName: 'Meezan Bank Limited',
    isDefault: true,
  };

  private availableBalancePaisa = 3892000; // Rs. 38,920.00
  private pendingBalancePaisa = 973000; // Rs. 9,730.00
  private totalPaidPaisa = 14500000; // Rs. 145,000.00
  private grossEarnedPaisa = 21975000; // Rs. 219,750.00
  private commissionDeductedPaisa = 2637000; // 12% commission = Rs. 26,370.00

  private history: PayoutRecord[] = [
    {
      id: 'po-101',
      hostId: 'host-101',
      amountPaisa: 4865000, // Rs. 48,650.00
      grossPaisa: 5528400, // Rs. 55,284.00
      commissionPaisa: 663400, // 12% = Rs. 6,634.00
      method: 'raast',
      accountDetails: 'Raast: PK89MEZN00098765432101',
      status: 'paid',
      referenceNo: 'RAAST-SBP-892109',
      createdAt: '2026-11-01T10:00:00.000Z',
      settledAt: '2026-11-01T10:05:00.000Z',
    },
    {
      id: 'po-102',
      hostId: 'host-101',
      amountPaisa: 5210000, // Rs. 52,100.00
      grossPaisa: 5920400,
      commissionPaisa: 710400,
      method: 'raast',
      accountDetails: 'Raast: PK89MEZN00098765432101',
      status: 'paid',
      referenceNo: 'RAAST-SBP-781204',
      createdAt: '2026-10-01T09:30:00.000Z',
      settledAt: '2026-10-01T09:35:00.000Z',
    },
    {
      id: 'po-103',
      hostId: 'host-101',
      amountPaisa: 4425000, // Rs. 44,250.00
      grossPaisa: 5028400,
      commissionPaisa: 603400,
      method: 'jazzcash',
      accountDetails: 'JazzCash: +92 300 9876543',
      status: 'paid',
      referenceNo: 'JC-PK-667102',
      createdAt: '2026-09-01T11:15:00.000Z',
      settledAt: '2026-09-01T11:20:00.000Z',
    },
  ];

  async getPayoutSummary(hostId: string): Promise<PayoutSummary> {
    await new Promise((resolve) => setTimeout(resolve, 250));
    return {
      availableBalancePaisa: this.availableBalancePaisa,
      pendingBalancePaisa: this.pendingBalancePaisa,
      totalPaidPaisa: this.totalPaidPaisa,
      grossEarnedPaisa: this.grossEarnedPaisa,
      commissionDeductedPaisa: this.commissionDeductedPaisa,
      payoutAccount: this.payoutAccount,
      history: [...this.history],
    };
  }

  async updatePayoutAccount(hostId: string, account: PayoutAccount): Promise<PayoutAccount> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    this.payoutAccount = { ...account };
    return this.payoutAccount;
  }

  async requestPayout(hostId: string, amountPaisa: number): Promise<PayoutRecord> {
    await new Promise((resolve) => setTimeout(resolve, 500));
    if (amountPaisa > this.availableBalancePaisa) {
      throw new Error('Requested payout amount exceeds available balance.');
    }

    const gross = Math.round(amountPaisa / 0.88);
    const comm = gross - amountPaisa;

    this.availableBalancePaisa -= amountPaisa;
    this.totalPaidPaisa += amountPaisa;

    const record: PayoutRecord = {
      id: `po-${Date.now()}`,
      hostId,
      amountPaisa,
      grossPaisa: gross,
      commissionPaisa: comm,
      method: this.payoutAccount.method,
      accountDetails: `${this.payoutAccount.method.toUpperCase()}: ${this.payoutAccount.accountNumber}`,
      status: 'paid', // Instant State Bank Raast settlement
      referenceNo: `RAAST-SBP-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: new Date().toISOString(),
      settledAt: new Date().toISOString(),
    };

    this.history.unshift(record);
    return record;
  }
}
