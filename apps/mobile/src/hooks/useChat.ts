import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { chatRepository } from '@/services';
import { useAppStore } from '@/store/appStore';
import { UserRole } from '@/types';

export function useChatMessages(bookingId: string | undefined) {
  return useQuery({
    queryKey: ['chatMessages', bookingId],
    queryFn: () => (bookingId ? chatRepository.getMessages(bookingId) : []),
    enabled: !!bookingId,
    refetchInterval: 3000, // Poll every 3 seconds for simulated live conversation
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  const user = useAppStore((state) => state.user);
  const activeRole = useAppStore((state) => state.activeRole);

  return useMutation({
    mutationFn: ({
      bookingId,
      text,
      roleOverride,
    }: {
      bookingId: string;
      text: string;
      roleOverride?: UserRole;
    }) => {
      const senderRole = roleOverride || activeRole;
      const senderId = user?.id || (senderRole === 'host' ? 'host-101' : 'usr-901');
      const senderName = user?.name
        ? `${user.name} (${senderRole === 'host' ? 'Host' : 'Driver'})`
        : senderRole === 'host'
        ? 'Hamza Khan (Host)'
        : 'Guest Driver';

      return chatRepository.sendMessage(bookingId, senderId, senderName, senderRole, text);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['chatMessages', variables.bookingId] });
    },
  });
}
