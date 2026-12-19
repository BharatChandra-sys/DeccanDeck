import { Link } from 'react-router';
import { Avatar, TimeAgo } from '../../components/ui.jsx';
import { STATUSES } from '../issues/issueLabels.jsx';
import { ROLES } from '../projects/roles.js';
import { useMarkAsRead } from './myQueries.js';

const roleName = (role) => ROLES[role].toLowerCase();

const TEXT = {
  ASSIGNED: () => 'assigned an issue to you',
  COMMENTED: () => 'commented',
  STATUS_CHANGED: ({ status }) => `moved this to ${STATUSES[status]}`,
  REOPENED: () => 'reopened this',
  GITHUB_CLOSED: () => 'shows this as closed',
  ADDED_TO_PROJECT: ({ role }) => `added you to the project as ${roleName(role)}`,
  ROLE_CHANGED: ({ role }) => `changed your role to ${roleName(role)}`,
};

export function NotificationItem({ item }) {
  const markAsRead = useMarkAsRead();
  const { id, type, actor, project, issue, details, isRead, createdAt } = item;
  const name = actor?.name ?? (type === 'GITHUB_CLOSED' ? 'GitHub' : 'Someone');
  return (
    <li>
      <Link
        to={`/projects/${project.id}${issue ? `/issues/${issue.id}` : ''}`}
        onClick={() => !isRead && markAsRead.mutate(id)}
        className="flex gap-3 px-4 py-3 text-small hover:bg-raised sm:px-5"
      >
        <Avatar name={name} />
        <span className="min-w-0 flex-1 pt-1">
          <span className="block wrap-anywhere">
            <span className="font-medium">{name}</span>{' '}
            {TEXT[type]?.(details ?? {}) ?? 'made a change'}
          </span>
          {issue && <span className="mt-0.5 block font-medium wrap-anywhere">{issue.title}</span>}
          {details?.reason && (
            <span className="mt-0.5 line-clamp-2 text-muted wrap-anywhere">{details.reason}</span>
          )}
          <span className="mt-0.5 block text-muted wrap-anywhere">
            {project.name}, <TimeAgo value={createdAt} />
          </span>
        </span>
        {!isRead && (
          <span className="mt-2.5 size-2 shrink-0 rounded-full bg-accent">
            <span className="sr-only">Unread</span>
          </span>
        )}
      </Link>
    </li>
  );
}
