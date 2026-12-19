import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api.js';
import { today } from '../../services/format.js';

const CHECK_EVERY_MS = 60_000;

export const useMySummary = () =>
  useQuery({
    queryKey: ['my', 'summary'],
    queryFn: async () => (await api.get(`/me/summary?today=${today()}`)).summary,
  });

export const useMyIssues = (search) =>
  useQuery({
    queryKey: ['my', 'issues', search],
    queryFn: () => api.get(`/me/issues?${search}`),
    placeholderData: keepPreviousData,
  });

export const useSearch = (search, enabled) =>
  useQuery({
    queryKey: ['my', 'search', search],
    queryFn: () => api.get(`/me/search?${search}`),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useNotifications = (search) =>
  useQuery({
    queryKey: ['my', 'notifications', search],
    queryFn: () => api.get(`/me/notifications?${search}`),
    placeholderData: keepPreviousData,
    refetchInterval: CHECK_EVERY_MS,
  });

export function useMarkAsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.post('/me/notifications/read', id ? { id } : {}),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['my', 'notifications'] }),
  });
}
