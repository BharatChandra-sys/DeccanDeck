import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from '../../services/api.js';

// Everything on screen that can change together with an issue.
const refreshIssue = (queryClient, projectId, issueId) =>
  Promise.all(
    [
      ['my'],
      ['projects'],
      ['issues', projectId],
      ['dashboard', projectId],
      ['activity', 'project', projectId],
      ...(issueId ? [['activity', issueId], ['comments', issueId]] : []),
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  );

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
    onSuccess: () => refreshIssue(queryClient, projectId),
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
      refreshIssue(queryClient, issue.projectId, issue.id);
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
      Promise.all([
        refreshIssue(queryClient, projectId, issue.id),
        queryClient.invalidateQueries({ queryKey: ['issue', issue.id] }),
      ]),
  });
}

export const useRevisions = (issueId, commentId) =>
  useQuery({
    queryKey: ['comments', issueId, 'revisions', commentId],
    queryFn: async () =>
      (await api.get(`/issues/${issueId}/comments/${commentId}/revisions`)).revisions,
  });

export function useCommentAction(issue, send, success) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    meta: { success },
    onSuccess: () => refreshIssue(queryClient, issue.projectId, issue.id),
  });
}
