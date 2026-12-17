import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { notify } from './notifications.js';

function handleExpiredSession(error) {
  if (error.code === 'UNAUTHENTICATED') queryClient.setQueryData(['me'], null);
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleExpiredSession }),
  mutationCache: new MutationCache({
    onError: handleExpiredSession,
    onSuccess: (data, variables, context, mutation) => {
      if (mutation.meta?.success) notify(mutation.meta.success);
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: (failures, error) => failures < 2 && (error.status === 0 || error.status >= 500),
    },
  },
});
