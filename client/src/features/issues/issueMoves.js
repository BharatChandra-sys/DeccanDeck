// Decides which buttons to show. The server enforces the same rules.
export function availableMoves(issue, project, me) {
  if (project.archivedAt || issue.archivedAt) return [];
  const isOwner = project.role === 'owner';
  const canWork = isOwner || issue.assignee?.id === me.id;
  const canReview = isOwner || issue.reporter?.id === me.id;
  const moves = {
    REPORTED: [{ status: 'TRIAGED', label: 'Mark as triaged' }],
    TRIAGED: canWork ? [{ status: 'IN_PROGRESS', label: 'Start work' }] : [],
    IN_PROGRESS: canWork
      ? [{ status: 'RESOLVED', label: 'Mark as resolved', ask: 'What fixed it? (optional)' }]
      : [],
    RESOLVED: canReview
      ? [
          { status: 'CLOSED', label: 'Close issue' },
          { status: 'IN_PROGRESS', label: 'Reopen', ask: 'Why is it being reopened?', required: true },
        ]
      : [],
    CLOSED: [],
  };
  return moves[issue.status];
}
