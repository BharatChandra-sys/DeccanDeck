import { canActAs } from '../projects/roles.js';

// Decides which buttons to show. The server enforces the same rules.
export function availableMoves(issue, project, me) {
  if (!canActAs(project, 'member') || issue.archivedAt) return [];
  const isManager = canActAs(project, 'admin');
  const canWork = isManager || issue.assignee?.id === me.id;
  const canReview = isManager || issue.reporter?.id === me.id;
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
