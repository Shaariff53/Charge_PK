import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { DisputeBody, ListingReportBody, SupportRequestBody } from '@charge-pk/shared';
import { disputeRepository } from '@/services';
import { useAppStore } from '@/store/appStore';

export function useDisputes() {
  const userId = useAppStore((state) => state.user?.id);
  return useQuery({ queryKey: ['disputes', userId], queryFn: () => disputeRepository.getDisputes(), enabled: !!userId });
}

export function useCreateDispute() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (report: DisputeBody) => disputeRepository.createDispute(report),
    onSuccess: () => {
      // An open report holds the booking's earnings: refresh the booking and the host's balance too.
      for (const key of ['disputes', 'notifications', 'booking', 'bookings', 'earnings']) queryClient.invalidateQueries({ queryKey: [key] });
    },
  });
}

export function useReportListing() {
  return useMutation({
    mutationFn: ({ chargerId, ...report }: ListingReportBody & { chargerId: string }) => disputeRepository.reportListing(chargerId, report),
  });
}

export function useContactSupport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: SupportRequestBody) => disputeRepository.contactSupport(request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
}
