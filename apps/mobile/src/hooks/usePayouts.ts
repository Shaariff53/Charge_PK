import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { payoutRepository } from '@/services';
import { PayoutAccount } from '@/types';
import { useAppStore } from '@/store/appStore';

export function usePayoutSummary() {
  const user = useAppStore((state) => state.user);
  const hostId = user?.id || 'host-101';

  return useQuery({
    queryKey: ['payoutSummary', hostId],
    queryFn: () => payoutRepository.getPayoutSummary(hostId),
  });
}

export function useUpdatePayoutAccount() {
  const queryClient = useQueryClient();
  const user = useAppStore((state) => state.user);
  const hostId = user?.id || 'host-101';

  return useMutation({
    mutationFn: (account: PayoutAccount) =>
      payoutRepository.updatePayoutAccount(hostId, account),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payoutSummary', hostId] });
    },
  });
}

export function useRequestPayout() {
  const queryClient = useQueryClient();
  const user = useAppStore((state) => state.user);
  const hostId = user?.id || 'host-101';

  return useMutation({
    mutationFn: (amountPaisa: number) =>
      payoutRepository.requestPayout(hostId, amountPaisa),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payoutSummary', hostId] });
    },
  });
}
