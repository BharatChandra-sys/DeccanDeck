import { Link } from 'react-router';
import { Avatar, TimeAgo } from '../../components/ui.jsx';
import { formatDate } from '../../services/format.js';
import { isOverdue, LEVELS, PriorityIcon, StatusBadge } from './issueLabels.jsx';
import { IssueLabels } from './LabelChip.jsx';

export function IssueRow({ issue, labels }) {
  const overdue = isOverdue(issue);
  return (
    <li>
      <Link
        to={`/projects/${issue.projectId}/issues/${issue.id}`}
        className="group flex items-start gap-3 px-4 py-3 text-small hover:bg-raised sm:items-center sm:px-5"
      >
        <span title={`${LEVELS[issue.priority]} priority`} className="mt-0.5 sm:mt-0">
          <PriorityIcon value={issue.priority} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-medium wrap-anywhere group-hover:underline">{issue.title}</span>
          <span className="mt-0.5 block text-muted wrap-anywhere">
            {issue.projectName && `${issue.projectName}. `}
            {issue.github
              ? `${issue.github.repo} #${issue.github.number}, added`
              : `Reported by ${issue.reporter?.name},`}{' '}
            <TimeAgo value={issue.createdAt} />
            {issue.github?.state === 'closed' && (
              <span className="font-medium text-warn">. Closed on GitHub</span>
            )}
            {issue.dueDate && (
              <span className={overdue ? 'font-medium text-danger' : ''}>
                {overdue ? '. Overdue, was due ' : '. Due '}
                {formatDate(issue.dueDate)}
              </span>
            )}
          </span>
          <IssueLabels issue={issue} labels={labels} className="mt-1.5" />
        </span>
        <StatusBadge status={issue.status} />
        {issue.assignee ? (
          <span title={`Assigned to ${issue.assignee.name}`} className="hidden sm:block">
            <span className="sr-only">Assigned to {issue.assignee.name}</span>
            <Avatar name={issue.assignee.name} />
          </span>
        ) : (
          <span title="Unassigned" className="hidden sm:block">
            <span className="sr-only">Unassigned</span>
            <span aria-hidden="true" className="block size-7 rounded-full border border-dashed border-edge" />
          </span>
        )}
      </Link>
    </li>
  );
}
