import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from '../../services/api.js';

export const useIssues = (projectId, search) =>
  useQuery({
    queryKey: ['issues', projectId, search],
    queryFn: () => api.get(`/projects/${projectId}/issues?${search}`),
    placeholderData: keepPreviousData,
  });

export const useIssue = (issueId) =>
  useQuery({
    queryKey: ['issue', issueId],
    queryFn: async () => (await api.get(`/issues/${issueId}`)).issue,
  });

export const useIssueFeed = (kind, issueId) =>
  useInfiniteQuery({
    queryKey: [kind, issueId],
    queryFn: ({ pageParam }) => api.get(`/issues/${issueId}/${kind}?page=${pageParam}`),
    initialPageParam: 1,
    getNextPageParam: ({ pagination: { page, totalPages } }) =>
      page < totalPages ? page + 1 : undefined,
  });

export function useCreateIssue(projectId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => api.post(`/projects/${projectId}/issues`, input),
    meta: { success: 'Issue reported' },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues', projectId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', projectId] });
      queryClient.invalidateQueries({ queryKey: ['activity', 'project', projectId] });
    },
  });
}

export function useIssueAction(issue, send, success) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => send({ ...input, version: issue.version }),
    meta: { success },
    onSuccess: ({ issue: updated }) => queryClient.setQueryData(['issue', issue.id], updated),
    onError: () => queryClient.invalidateQueries({ queryKey: ['issue', issue.id] }),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['activity', issue.id] });
      queryClient.invalidateQueries({ queryKey: ['activity', 'project', issue.projectId] });
      queryClient.invalidateQueries({ queryKey: ['comments', issue.id] });
      queryClient.invalidateQueries({ queryKey: ['issues', issue.projectId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', issue.projectId] });
    },
  });
}

export function useMoveIssue(projectId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ issue, status, reason }) =>
      api.post(`/issues/${issue.id}/transitions`, {
        status,
        version: issue.version,
        ...(reason && { reason }),
      }),
    meta: { success: 'Status updated' },
    onSettled: (data, error, { issue }) =>
      Promise.all(
        [
          ['issues', projectId],
          ['dashboard', projectId],
          ['issue', issue.id],
          ['activity', issue.id],
          ['activity', 'project', projectId],
        ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      ),
  });
}

export function useAddComment(issueId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content) => api.post(`/issues/${issueId}/comments`, { content }),
    meta: { success: 'Comment posted' },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['comments', issueId] }),
  });
}
