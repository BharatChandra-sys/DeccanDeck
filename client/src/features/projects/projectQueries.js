import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api.js';

export const useProjects = ({ page, archived }) =>
  useQuery({
    queryKey: ['projects', { page, archived }],
    queryFn: () => api.get(`/projects?page=${page}&archived=${archived}`),
    placeholderData: keepPreviousData,
  });

export const useProject = (projectId) =>
  useQuery({
    queryKey: ['project', projectId],
    queryFn: async () => (await api.get(`/projects/${projectId}`)).project,
  });

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => api.post('/projects', input),
    meta: { success: 'Project created' },
    onSuccess: () =>
      Promise.all(
        [['my'], ['projects']].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      ),
  });
}

export function useProjectAction(projectId, send, success) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    meta: { success },
    onSettled: () =>
      Promise.all(
        [
          ['my'],
          ['projects'],
          ['project', projectId],
          ['issues', projectId],
          ['dashboard', projectId],
          ['issue'],
          ['activity'],
        ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      ),
  });
}
