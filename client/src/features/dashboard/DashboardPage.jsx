import { useQuery } from '@tanstack/react-query';
import { Link, useOutletContext } from 'react-router';
import { Panel, PanelNote } from '../../components/Panel.jsx';
import { Stat } from '../../components/Stat.jsx';
import { buttonClass, cardClass, EmptyState, QueryState } from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { LEVELS, StatusIcon, STATUSES } from '../issues/issueLabels.jsx';
import { useIssues } from '../issues/issueQueries.js';
import { canActAs } from '../projects/roles.js';
import { IssueRow } from '../issues/IssueRow.jsx';

const STATUS_FILL = {
  REPORTED: 'bg-edge',
  TRIAGED: 'bg-edge',
  IN_PROGRESS: 'bg-warn',
  RESOLVED: 'bg-done',
  CLOSED: 'bg-edge',
};

function Breakdown({ title, labels, counts, total, linkTo, icon, fill }) {
  return (
    <section className={`${cardClass} p-5`}>
      <h2 className="text-card">{title}</h2>
      <ul className="mt-3">
        {Object.entries(labels).map(([key, label]) => (
          <li key={key}>
            <Link
              to={linkTo(key)}
              className="-mx-2 grid min-h-10 grid-cols-[7.5rem_minmax(0,1fr)_2rem] items-center gap-3 rounded-md px-2 text-small hover:bg-raised"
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

function IssuePanel({ title, project, search, seeAll, empty }) {
  const issues = useIssues(project.id, `${search}&limit=5`);
  return (
    <Panel title={title} seeAll={seeAll}>
      <QueryState query={issues}>
        {({ issues: items }) =>
          items.length === 0 ? (
            <PanelNote>{empty}</PanelNote>
          ) : (
            <ul className="divide-y divide-line">
              {items.map((issue) => (
                <IssueRow key={issue.id} issue={issue} labels={project.labels} />
              ))}
            </ul>
          )
        }
      </QueryState>
    </Panel>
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
            <p className="-mt-4 max-w-prose text-small text-muted">{project.description}</p>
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
              <p>
                Bring in the open issues from a GitHub repository, or report one yourself. Imported
                issues keep up with changes on GitHub.
              </p>
              <div className="flex flex-wrap gap-3">
                {canActAs(project, 'admin') && (
                  <Link to={`/projects/${project.id}/github`} className={buttonClass()}>
                    Import from GitHub
                  </Link>
                )}
                {canActAs(project, 'member') && (
                  <Link to={`${issuesPath}/new`} className={buttonClass('secondary')}>
                    Report the first issue
                  </Link>
                )}
              </div>
            </EmptyState>
          ) : (
            <>
              <div className="grid items-start gap-6 xl:grid-cols-2">
                <IssuePanel
                  title="Your work"
                  project={project}
                  search={`state=open&assignee=${me.id}&sort=-priority`}
                  seeAll={`${issuesPath}?assignee=${me.id}&sort=-priority`}
                  empty="Nothing is assigned to you right now."
                />
                <IssuePanel
                  title="Waiting for someone"
                  project={project}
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
                  fill={() => 'bg-edge'}
                />
              </div>
            </>
          )}
        </div>
      )}
    </QueryState>
  );
}
