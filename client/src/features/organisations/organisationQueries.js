import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api.js';

export const useOrganisations = () =>
  useQuery({
    queryKey: ['organisations'],
    queryFn: async () => (await api.get('/organisations')).organisations,
  });

export const useOrganisation = (id) =>
  useQuery({
    queryKey: ['organisation', id],
    queryFn: async () => (await api.get(`/organisations/${id}`)).organisation,
    enabled: Boolean(id),
  });

export const useOrganisationProjects = (id, { page, archived }) =>
  useQuery({
    queryKey: ['projects', 'organisation', id, { page, archived }],
    queryFn: () => api.get(`/organisations/${id}/projects?page=${page}&archived=${archived}`),
    placeholderData: keepPreviousData,
  });

export const useInvites = (id) =>
  useQuery({
    queryKey: ['organisation', id, 'invites'],
    queryFn: async () => (await api.get(`/organisations/${id}/invites`)).invites,
  });

export const useOrganisationHistory = (id, page) =>
  useQuery({
    queryKey: ['organisation', id, 'history', page],
    queryFn: () => api.get(`/organisations/${id}/history?page=${page}`),
    placeholderData: keepPreviousData,
  });

export const useInvite = (token) =>
  useQuery({
    queryKey: ['invite', token],
    queryFn: async () => (await api.post('/invites/read', { token })).invite,
    enabled: Boolean(token),
    retry: false,
  });

export function useOrganisationAction(send, success) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    meta: { success },
    onSuccess: () =>
      Promise.all(
        [['organisations'], ['organisation'], ['projects'], ['project'], ['my']].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}
