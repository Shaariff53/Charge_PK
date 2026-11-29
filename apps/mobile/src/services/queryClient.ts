import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes fresh data
      gcTime: 1000 * 60 * 60 * 24, // 24 hours cache
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});
