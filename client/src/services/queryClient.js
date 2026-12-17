import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

function handleExpiredSession(error) {
  if (error.code === 'UNAUTHENTICATED') queryClient.setQueryData(['me'], null);
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleExpiredSession }),
  mutationCache: new MutationCache({ onError: handleExpiredSession }),
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: (failures, error) => failures < 2 && (error.status === 0 || error.status >= 500),
    },
  },
});
