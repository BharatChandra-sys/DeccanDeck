import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api.js';

async function fetchMe() {
  try {
    return (await api.get('/auth/me')).user;
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

const clearUserData = (queryClient) =>
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' });

export const useMe = () => useQuery({ queryKey: ['me'], queryFn: fetchMe, staleTime: Infinity });

export const useAbout = () =>
  useQuery({
    queryKey: ['about'],
    queryFn: () => api.get('/about'),
    staleTime: Infinity,
    retry: false,
  });

export function useSignIn(path) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => api.post(`/auth/${path}`, input),
    onSuccess: ({ user }) => {
      clearUserData(queryClient);
      queryClient.setQueryData(['me'], user);
    },
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSuccess: () => {
      queryClient.setQueryData(['me'], null);
      clearUserData(queryClient);
    },
  });
}
