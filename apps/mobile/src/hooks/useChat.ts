import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { chatRepository } from '@/services';

/** A booking's messages. Polls while open, so replies from the other side appear. */
export function useChatMessages(bookingId: string | undefined) {
  return useQuery({
    queryKey: ['chatMessages', bookingId],
    queryFn: () => (bookingId ? chatRepository.getMessages(bookingId) : []),
    enabled: !!bookingId,
    refetchInterval: 4000,
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ bookingId, text }: { bookingId: string; text: string }) => chatRepository.sendMessage(bookingId, text),
    onSuccess: (_, variables) => queryClient.invalidateQueries({ queryKey: ['chatMessages', variables.bookingId] }),
  });
}

export function useMarkChatRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (bookingId: string) => chatRepository.markAsRead(bookingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['booking'] });
    },
  });
}
