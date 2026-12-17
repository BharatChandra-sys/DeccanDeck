import { useQuery } from '@tanstack/react-query';
import { Link, useOutletContext } from 'react-router';
import { QueryState } from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { LEVELS, STATUSES } from '../issues/issueLabels.jsx';

function Breakdown({ title, labels, counts, total, linkTo }) {
  return (
    <section>
      <h2 className="text-lg font-semibold">{title}</h2>
      <ul className="mt-4 space-y-1">
        {Object.entries(labels).map(([key, label]) => (
          <li key={key}>
            <Link
              to={linkTo(key)}
              className="group grid min-h-9 grid-cols-[6rem_minmax(0,1fr)_2.5rem] items-center gap-3 text-sm"
            >
              <span className="group-hover:underline">{label}</span>
              <span aria-hidden="true" className="h-3">
                <span
                  className="block h-full rounded-r-sm bg-accent"
                  style={{ width: `${total ? (counts[key] / total) * 100 : 0}%` }}
                />
              </span>
              <span className="text-right font-medium tabular-nums">{counts[key]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DashboardPage() {
  const { me, project } = useOutletContext();
  const issuesPath = `/projects/${project.id}/issues`;
  const dashboard = useQuery({
    queryKey: ['dashboard', project.id],
    queryFn: async () => (await api.get(`/dashboard/${project.id}`)).dashboard,
  });

  return (
    <QueryState query={dashboard}>
      {({ total, open, openCritical, assignedToMe, byStatus, bySeverity }) => (
        <div className="space-y-12">
          {project.description && <p className="max-w-prose text-muted">{project.description}</p>}
          <dl className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
            {[
              ['Open', open],
              ['Open and critical', openCritical],
              ['Open, assigned to you', assignedToMe],
              ['All issues', total],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-sm text-muted">{label}</dt>
                <dd className="text-3xl font-semibold tracking-tight">{value}</dd>
              </div>
            ))}
          </dl>
          {total === 0 ? (
            <p className="border-y border-line py-10 text-muted">
              Nothing has been reported yet.{' '}
              {!project.archivedAt && (
                <Link to={`${issuesPath}/new`} className="text-accent underline">
                  Report the first issue
                </Link>
              )}
            </p>
          ) : (
            <div className="grid gap-12 md:grid-cols-2 md:gap-16">
              <Breakdown
                title="By status"
                labels={STATUSES}
                counts={byStatus}
                total={total}
                linkTo={(status) => `${issuesPath}?status=${status}`}
              />
              <Breakdown
                title="By severity"
                labels={LEVELS}
                counts={bySeverity}
                total={total}
                linkTo={(severity) => `${issuesPath}?severity=${severity}`}
              />
            </div>
          )}
          {assignedToMe > 0 && (
            <p className="text-sm">
              <Link to={`${issuesPath}?assignee=${me.id}`} className="text-accent underline">
                See issues assigned to you
              </Link>
            </p>
          )}
        </div>
      )}
    </QueryState>
  );
}
