import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link, useOutletContext, useSearchParams } from 'react-router';
import {
  Avatar,
  cardClass,
  EmptyState,
  inputClass,
  Pagination,
  QueryState,
  TimeAgo,
} from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { actorName, describeActivity } from '../issues/describeActivity.js';

function ActivityRow({ log, projectId }) {
  const name = actorName(log);
  return (
    <li className="flex gap-3 px-4 py-3.5 text-sm sm:px-5">
      <Avatar name={name} />
      <div className="min-w-0 flex-1 pt-1">
        <p className="wrap-anywhere">
          <span className="font-medium">{name}</span> {describeActivity(log)}
        </p>
        {log.changes?.reason && (
          <p className="mt-1 whitespace-pre-wrap text-muted wrap-anywhere">{log.changes.reason}</p>
        )}
        {log.issue && (
          <Link
            to={`/projects/${projectId}/issues/${log.issue.id}`}
            className="mt-1 inline-block font-medium text-accent wrap-anywhere hover:underline"
          >
            {log.issue.title}
          </Link>
        )}
      </div>
      <span className="shrink-0 pt-1 text-muted">
        <TimeAgo value={log.createdAt} />
      </span>
    </li>
  );
}

export function ActivityPage() {
  const { project } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const search = params.toString();
  const query = useQuery({
    queryKey: ['activity', 'project', project.id, search],
    queryFn: () => api.get(`/projects/${project.id}/activity?${search}`),
    placeholderData: keepPreviousData,
  });

  const choose = (key) => (event) => {
    const next = new URLSearchParams(params);
    next.delete('page');
    if (event.target.value) next.set(key, event.target.value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Activity</h2>
        <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
          <select
            aria-label="About"
            className={inputClass}
            value={params.get('about') ?? ''}
            onChange={choose('about')}
          >
            <option value="">Everything</option>
            <option value="issues">Issues</option>
            <option value="project">Project and members</option>
          </select>
          <select
            aria-label="Person"
            className={inputClass}
            value={params.get('actor') ?? ''}
            onChange={choose('actor')}
          >
            <option value="">Anyone</option>
            {project.members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <QueryState query={query}>
        {({ activity, pagination }) => (
          <div className={query.isPlaceholderData ? 'opacity-60' : ''}>
            {activity.length === 0 ? (
              <EmptyState title="Nothing to show">
                <p>No changes match what you chose.</p>
              </EmptyState>
            ) : (
              <ul className={`${cardClass} divide-y divide-line`}>
                {activity.map((log) => (
                  <ActivityRow key={log.id} log={log} projectId={project.id} />
                ))}
              </ul>
            )}
            <Pagination
              pagination={pagination}
              onChange={(page) => {
                const next = new URLSearchParams(params);
                next.set('page', page);
                setParams(next);
              }}
            />
          </div>
        )}
      </QueryState>
    </div>
  );
}
