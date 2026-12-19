import { useQuery } from '@tanstack/react-query';
import { Link, useOutletContext } from 'react-router';
import { Panel, PanelNote } from '../../components/Panel.jsx';
import { Stat } from '../../components/Stat.jsx';
import { Avatar, cardClass, QueryState } from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { formatDayMonth } from '../../services/format.js';
import { IssueRow } from '../issues/IssueRow.jsx';

const SERIES = [
  ['reported', 'Reported', 'bg-edge'],
  ['resolved', 'Resolved', 'bg-done'],
];

const sum = (weeks, key) => weeks.reduce((total, week) => total + week[key], 0);

function formatDays(days) {
  if (days === null) return 'No data yet';
  if (days < 1) return 'Under a day';
  const rounded = Math.round(days * 10) / 10;
  return `${rounded} ${rounded === 1 ? 'day' : 'days'}`;
}

function WeeklyTable({ weeks }) {
  return (
    <details className="mt-4 text-small">
      <summary className="inline-block py-1.5 font-medium text-muted hover:text-ink">
        Show as a table
      </summary>
      <table className="mt-2 w-full text-left">
        <thead className="text-muted">
          <tr>
            <th scope="col" className="py-1.5 font-medium">
              Week of
            </th>
            {SERIES.map(([key, name]) => (
              <th key={key} scope="col" className="py-1.5 text-right font-medium">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week.start} className="border-t border-line tabular-nums">
              <th scope="row" className="py-1.5 font-normal">
                {formatDayMonth(week.start)}
              </th>
              {SERIES.map(([key]) => (
                <td key={key} className="py-1.5 text-right">
                  {week[key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

function WeeklyChart({ weeks }) {
  const top = Math.max(1, ...weeks.flatMap(({ reported, resolved }) => [reported, resolved]));
  return (
    <section className={`${cardClass} p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-card">Reported and resolved each week</h3>
        <ul className="flex gap-4 text-small text-muted">
          {SERIES.map(([key, name, color]) => (
            <li key={key} className="flex items-center gap-2">
              <span aria-hidden="true" className={`size-2.5 rounded-xs ${color}`} />
              {name}
            </li>
          ))}
        </ul>
      </div>
      <div aria-hidden="true" className="relative mt-6 text-caption text-muted">
        <span className="absolute -top-2 left-0 tabular-nums">{top}</span>
        <span className="absolute top-42 left-0 tabular-nums">0</span>
        <div className="ml-7 flex h-44 items-end gap-1 border-y border-line sm:gap-3">
          {weeks.map((week) => (
            <div
              key={week.start}
              className="group relative flex h-full min-w-0 flex-1 items-end justify-center gap-0.5 hover:bg-raised"
            >
              {SERIES.map(([key, , color]) => (
                <span
                  key={key}
                  className={`w-full max-w-5 rounded-t-sm ${color}`}
                  style={{ height: `${(week[key] / top) * 100}%` }}
                />
              ))}
              <span className="pointer-events-none absolute top-2 z-10 hidden rounded-md bg-ink px-2.5 py-1.5 whitespace-nowrap text-canvas group-hover:block">
                Week of {formatDayMonth(week.start)}
                <br />
                {week.reported} reported, {week.resolved} resolved
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 ml-7 flex gap-1 sm:gap-3">
          {weeks.map(({ start }, index) => (
            <span key={start} className="min-w-0 flex-1 text-center whitespace-nowrap">
              <span className={index % 2 ? 'hidden sm:inline' : ''}>{formatDayMonth(start)}</span>
            </span>
          ))}
        </div>
      </div>
      <WeeklyTable weeks={weeks} />
    </section>
  );
}

function Workload({ workload, issuesPath }) {
  const top = Math.max(1, ...workload.map(({ open }) => open));
  return (
    <Panel as="h3" title="Open issues per person">
      {workload.length === 0 ? (
        <PanelNote>There are no open issues.</PanelNote>
      ) : (
        <ul className="p-2 sm:p-3">
          {workload.map(({ person, open, inProgress }) => (
            <li key={person?.id ?? 'unassigned'}>
              <Link
                to={`${issuesPath}?assignee=${person?.id ?? 'unassigned'}`}
                className="grid min-h-12 grid-cols-[minmax(0,10rem)_minmax(0,1fr)_2rem] items-center gap-3 rounded-md px-2 text-small hover:bg-raised"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {person ? (
                    <Avatar name={person.name} />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="size-7 shrink-0 rounded-full border border-dashed border-edge"
                    />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate">{person?.name ?? 'Unassigned'}</span>
                    {inProgress > 0 && (
                      <span className="block text-caption text-muted">{inProgress} in progress</span>
                    )}
                  </span>
                </span>
                <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-raised">
                  <span
                    className="block h-full rounded-full bg-edge"
                    style={{ width: `${(open / top) * 100}%` }}
                  />
                </span>
                <span className="text-right font-medium tabular-nums">{open}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function ReportsPage() {
  const { project } = useOutletContext();
  const issuesPath = `/projects/${project.id}/issues`;
  const report = useQuery({
    queryKey: ['dashboard', project.id, 'report'],
    queryFn: async () => (await api.get(`/dashboard/${project.id}/report`)).report,
  });

  return (
    <QueryState query={report}>
      {({ weeks, medianDaysToResolve, workload, oldestOpen }) => (
        <div className="space-y-6">
          <div>
            <h2 className="text-section">Reports</h2>
            <p className="mt-1 text-small text-muted">
              The last eight weeks in this project. Weeks start on Monday.
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            <Stat label="Reported" value={sum(weeks, 'reported')} />
            <Stat label="Resolved" value={sum(weeks, 'resolved')} />
            <Stat label="Usual time to resolve" value={formatDays(medianDaysToResolve)} />
          </dl>
          <WeeklyChart weeks={weeks} />
          <div className="grid items-start gap-6 xl:grid-cols-2">
            <Workload workload={workload} issuesPath={issuesPath} />
            <Panel as="h3" title="Open the longest" seeAll={`${issuesPath}?sort=createdAt`}>
              {oldestOpen.length === 0 ? (
                <PanelNote>There are no open issues.</PanelNote>
              ) : (
                <ul className="divide-y divide-line">
                  {oldestOpen.map((issue) => (
                    <IssueRow key={issue.id} issue={issue} labels={project.labels} />
                  ))}
                </ul>
              )}
            </Panel>
          </div>
          <p className="text-small text-muted">
            The usual time is the middle value, so one very slow issue does not distort it.
          </p>
        </div>
      )}
    </QueryState>
  );
}
