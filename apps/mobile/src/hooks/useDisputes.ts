import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { disputeRepository } from '@/services';
import { useAppStore } from '@/store/appStore';
import { DisputeReport } from '@/types';

export function useDisputes() {
  const user = useAppStore((state) => state.user);
  const userId = user?.id || 'usr-901';

  return useQuery({
    queryKey: ['disputes', userId],
    queryFn: () => disputeRepository.getDisputes(userId),
  });
}

export function useCreateDispute() {
  const queryClient = useQueryClient();
  const user = useAppStore((state) => state.user);

  return useMutation({
    mutationFn: (report: Omit<DisputeReport, 'id' | 'status' | 'createdAt' | 'reportedByUserId'>) => {
      const reportedByUserId = user?.id || 'usr-901';
      return disputeRepository.createDispute({
        ...report,
        reportedByUserId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disputes'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}
