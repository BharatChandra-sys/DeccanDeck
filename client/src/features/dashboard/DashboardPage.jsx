import { useQuery } from '@tanstack/react-query';
import { Link, useOutletContext } from 'react-router';
import { buttonClass, EmptyState, QueryState } from '../../components/ui.jsx';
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
              ['Open', open, ''],
              ['Open and critical', openCritical, '?severity=CRITICAL'],
              ['Open, assigned to you', assignedToMe, `?assignee=${me.id}`],
              ['All issues', total, '?state=all'],
            ].map(([label, value, filter]) => (
              <div key={label} className="group relative flex flex-col-reverse justify-end">
                <dt className="mt-1 text-sm text-muted">
                  <Link
                    to={issuesPath + filter}
                    className="underline decoration-line underline-offset-4 group-hover:text-ink group-hover:decoration-current after:absolute after:inset-0"
                  >
                    {label}
                  </Link>
                </dt>
                <dd className="text-3xl font-semibold tracking-tight">{value}</dd>
              </div>
            ))}
          </dl>
          {total === 0 ? (
            <EmptyState title="Nothing has been reported yet">
              <p>Once issues come in, this page shows how many are open, critical or yours.</p>
              {!project.archivedAt && (
                <Link to={`${issuesPath}/new`} className={buttonClass()}>
                  Report the first issue
                </Link>
              )}
            </EmptyState>
          ) : (
            <div className="grid gap-12 md:grid-cols-2 md:gap-16">
              <Breakdown
                title="By status"
                labels={STATUSES}
                counts={byStatus}
                total={total}
                linkTo={(status) => `${issuesPath}?state=all&status=${status}`}
              />
              <Breakdown
                title="By severity"
                labels={LEVELS}
                counts={bySeverity}
                total={total}
                linkTo={(severity) => `${issuesPath}?state=all&severity=${severity}`}
              />
            </div>
          )}
        </div>
      )}
    </QueryState>
  );
}
