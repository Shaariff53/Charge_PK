import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PayoutAccountBody } from '@charge-pk/shared';
import { payoutRepository } from '@/services';
import { useAppStore } from '@/store/appStore';

/** The host's earnings from completed bookings, payout account and payout requests. */
export function useEarnings() {
  const userId = useAppStore((state) => state.user?.id);
  const isHost = useAppStore((state) => state.user?.roles.includes('host') ?? false);
  return useQuery({ queryKey: ['earnings', userId], queryFn: () => payoutRepository.getEarnings(), enabled: !!userId && isHost });
}

export function useUpdatePayoutAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (account: PayoutAccountBody) => payoutRepository.updatePayoutAccount(account),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['earnings'] }),
  });
}

export function useRequestPayout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (amountPaisa: number) => payoutRepository.requestPayout(amountPaisa),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['earnings'] }),
  });
}
