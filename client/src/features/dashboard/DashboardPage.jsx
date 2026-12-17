import { useQuery } from '@tanstack/react-query';
import { Link, useOutletContext } from 'react-router';
import { Icon } from '../../components/Icon.jsx';
import { buttonClass, cardClass, EmptyState, QueryState } from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { LEVELS, StatusIcon, STATUSES } from '../issues/issueLabels.jsx';
import { useIssues } from '../issues/issueQueries.js';
import { canActAs } from '../projects/roles.js';
import { IssueRow } from '../issues/IssueRow.jsx';

const STATUS_FILL = {
  REPORTED: 'bg-reported',
  TRIAGED: 'bg-triaged',
  IN_PROGRESS: 'bg-progress',
  RESOLVED: 'bg-resolved',
  CLOSED: 'bg-closed',
};

function Stat({ label, value, icon, to, isUrgent }) {
  return (
    <div className={`${cardClass} group relative p-4 hover:border-muted sm:p-5`}>
      <dt className="flex items-center justify-between gap-2 text-sm text-muted">
        <Link to={to} className="group-hover:text-ink group-hover:underline after:absolute after:inset-0">
          {label}
        </Link>
        <Icon name={icon} className={`size-5 ${isUrgent ? 'text-danger' : ''}`} />
      </dt>
      <dd className={`mt-2 text-3xl font-semibold tracking-tight ${isUrgent ? 'text-danger' : ''}`}>
        {value}
      </dd>
    </div>
  );
}

function Breakdown({ title, labels, counts, total, linkTo, icon, fill }) {
  return (
    <section className={`${cardClass} p-5`}>
      <h2 className="font-semibold">{title}</h2>
      <ul className="mt-3">
        {Object.entries(labels).map(([key, label]) => (
          <li key={key}>
            <Link
              to={linkTo(key)}
              className="-mx-2 grid min-h-10 grid-cols-[7.5rem_minmax(0,1fr)_2rem] items-center gap-3 rounded-md px-2 text-sm hover:bg-raised"
            >
              <span className="flex items-center gap-2">
                {icon(key)}
                {label}
              </span>
              <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-raised">
                <span
                  className={`block h-full rounded-full ${fill(key)}`}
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

function IssuePanel({ title, projectId, search, seeAll, empty }) {
  const issues = useIssues(projectId, `${search}&limit=5`);
  return (
    <section className={`${cardClass} overflow-hidden`}>
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
        <h2 className="font-semibold">{title}</h2>
        <Link
          to={seeAll}
          aria-label={`See all: ${title}`}
          className="text-sm font-medium text-accent hover:underline"
        >
          See all
        </Link>
      </div>
      <QueryState query={issues}>
        {({ issues: items }) =>
          items.length === 0 ? (
            <p className="px-5 py-8 text-sm text-muted">{empty}</p>
          ) : (
            <ul className="divide-y divide-line">
              {items.map((issue) => (
                <IssueRow key={issue.id} issue={issue} />
              ))}
            </ul>
          )
        }
      </QueryState>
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
        <div className="space-y-6">
          {project.description && (
            <p className="-mt-4 max-w-prose text-muted">{project.description}</p>
          )}
          <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Stat label="Open" value={open} icon="issues" to={issuesPath} />
            <Stat
              label="Open and critical"
              value={openCritical}
              icon="alert"
              to={`${issuesPath}?severity=CRITICAL`}
              isUrgent={openCritical > 0}
            />
            <Stat
              label="Open, assigned to you"
              value={assignedToMe}
              icon="person"
              to={`${issuesPath}?assignee=${me.id}`}
            />
            <Stat label="All issues" value={total} icon="overview" to={`${issuesPath}?state=all`} />
          </dl>
          {total === 0 ? (
            <EmptyState title="Nothing has been reported yet">
              <p>Once issues come in, this page shows how many are open, critical or yours.</p>
              {canActAs(project, 'member') && (
                <Link to={`${issuesPath}/new`} className={buttonClass('secondary')}>
                  Report the first issue
                </Link>
              )}
            </EmptyState>
          ) : (
            <>
              <div className="grid items-start gap-6 xl:grid-cols-2">
                <IssuePanel
                  title="Your work"
                  projectId={project.id}
                  search={`state=open&assignee=${me.id}&sort=-priority`}
                  seeAll={`${issuesPath}?assignee=${me.id}&sort=-priority`}
                  empty="Nothing is assigned to you right now."
                />
                <IssuePanel
                  title="Waiting for someone"
                  projectId={project.id}
                  search="state=open&assignee=unassigned&sort=-priority"
                  seeAll={`${issuesPath}?assignee=unassigned&sort=-priority`}
                  empty="Every open issue has an assignee."
                />
              </div>
              <div className="grid items-start gap-6 xl:grid-cols-2">
                <Breakdown
                  title="By status"
                  labels={STATUSES}
                  counts={byStatus}
                  total={total}
                  linkTo={(status) => `${issuesPath}?state=all&status=${status}`}
                  icon={(status) => <StatusIcon status={status} />}
                  fill={(status) => STATUS_FILL[status]}
                />
                <Breakdown
                  title="By severity"
                  labels={LEVELS}
                  counts={bySeverity}
                  total={total}
                  linkTo={(severity) => `${issuesPath}?state=all&severity=${severity}`}
                  icon={() => null}
                  fill={() => 'bg-accent'}
                />
              </div>
            </>
          )}
        </div>
      )}
    </QueryState>
  );
}
