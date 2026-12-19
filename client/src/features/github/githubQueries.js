import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api.js';
import { notify } from '../../services/notifications.js';

const CHECK_EVERY_MS = 10 * 60 * 1000;

const ISSUE_KEYS = ['my', 'projects', 'issues', 'dashboard', 'issue', 'activity'];
const refreshIssues = (queryClient) =>
  Promise.all(ISSUE_KEYS.map((key) => queryClient.invalidateQueries({ queryKey: [key] })));

export const useGithubConnection = (enabled = true) =>
  useQuery({
    queryKey: ['github-connection'],
    queryFn: async () => (await api.get('/auth/github')).connection,
    enabled,
  });

// "start" logs in with GitHub, "connect" adds GitHub to the account that is logged in.
export const useGoToGithub = (action) =>
  useMutation({
    mutationFn: () => api.post(`/auth/github/${action}`),
    onSuccess: ({ url }) => window.location.assign(url),
  });

export const useGithubRepos = (projectId) =>
  useQuery({
    queryKey: ['github-repos', projectId],
    queryFn: async () => (await api.get(`/projects/${projectId}/github`)).repos,
  });

// Checks GitHub while the project is open. The server skips the check if one was made recently.
export function useGithubUpdates(project) {
  const queryClient = useQueryClient();
  const repos = useGithubRepos(project.id);
  return useQuery({
    queryKey: ['github-updates', project.id],
    queryFn: async () => {
      const result = await api.post(`/projects/${project.id}/github/sync`, {});
      queryClient.setQueryData(['github-repos', project.id], result.repos);
      if (result.updated > 0) await refreshIssues(queryClient);
      return result;
    },
    enabled: !project.archivedAt && repos.data?.length > 0,
    staleTime: CHECK_EVERY_MS,
    refetchInterval: CHECK_EVERY_MS,
    retry: false,
  });
}

export const useGithubSearch = (projectId, search) =>
  useQuery({
    queryKey: ['github-search', projectId, search],
    queryFn: () =>
      api.get(`/projects/${projectId}/github/issues?${new URLSearchParams(search)}`),
    enabled: Boolean(search),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    retry: false,
  });

export function useImportIssues(projectId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => api.post(`/projects/${projectId}/github/import`, input),
    onSuccess: ({ imported }) => {
      notify(`${imported} ${imported === 1 ? 'issue' : 'issues'} imported`);
      return Promise.all([
        refreshIssues(queryClient),
        queryClient.invalidateQueries({ queryKey: ['github-repos', projectId] }),
        queryClient.invalidateQueries({ queryKey: ['github-search', projectId] }),
      ]);
    },
  });
}

export function useStopFollowing(projectId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (repoId) => api.delete(`/projects/${projectId}/github/repos/${repoId}`),
    meta: { success: 'Stopped following' },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['github-repos', projectId] }),
  });
}
