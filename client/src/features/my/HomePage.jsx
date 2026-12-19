import { Link, useOutletContext } from 'react-router';
import { Panel, PanelNote } from '../../components/Panel.jsx';
import { Stat } from '../../components/Stat.jsx';
import { buttonClass, cardClass, QueryState } from '../../components/ui.jsx';
import { useTitle } from '../../services/useTitle.js';
import { IssueRow } from '../issues/IssueRow.jsx';
import { ProjectCards } from '../projects/ProjectCards.jsx';
import { useProjects } from '../projects/projectQueries.js';
import { useMyIssues, useMySummary, useNotifications } from './myQueries.js';
import { NotificationItem } from './NotificationItem.jsx';

const STEPS = [
  ['Create a project', 'One project holds the issues for one app or team.'],
  ['Add your team', 'On the Members page, add people by the email they signed up with.'],
  ['Report the first issue', 'Say what is going wrong, how bad it is, and who should fix it.'],
];

function GettingStarted() {
  return (
    <section className={`${cardClass} max-w-3xl p-5 sm:p-6`}>
      <h2 className="text-section">Set up your first project</h2>
      <ol className="mt-5 space-y-4">
        {STEPS.map(([title, text], index) => (
          <li key={title} className="flex gap-4">
            <span
              aria-hidden="true"
              className="flex size-7 shrink-0 items-center justify-center rounded-full bg-raised text-small font-semibold"
            >
              {index + 1}
            </span>
            <span className="text-small">
              <span className="block pt-1 font-medium">{title}</span>
              <span className="text-muted">{text}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/projects/new" className={buttonClass()}>
          Create a project
        </Link>
        <Link to="/help" className={buttonClass('secondary')}>
          How it works
        </Link>
      </div>
      <p className="mt-5 text-small text-muted">
        Joining a team? Ask them to add you with the email you signed up with.
      </p>
    </section>
  );
}

function Numbers() {
  const summary = useMySummary();
  return (
    <QueryState query={summary}>
      {({ assigned, overdue, dueSoon, reported }) => (
        <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <Stat label="Assigned to you" value={assigned} icon="person" to="/my-issues" />
          <Stat
            label="Overdue"
            value={overdue}
            icon="alert"
            to="/my-issues?sort=dueDate"
            isUrgent={overdue > 0}
          />
          <Stat label="Due in 7 days" value={dueSoon} icon="calendar" to="/my-issues?sort=dueDate" />
          <Stat
            label="Open, reported by you"
            value={reported}
            icon="issues"
            to="/my-issues?relation=reporter"
          />
        </dl>
      )}
    </QueryState>
  );
}

function UpNext() {
  const issues = useMyIssues('relation=assignee&state=open&sort=dueDate&limit=5');
  return (
    <Panel title="Up next for you" seeAll="/my-issues?sort=dueDate">
      <QueryState query={issues}>
        {({ issues: items }) =>
          items.length === 0 ? (
            <PanelNote>Nothing is assigned to you right now.</PanelNote>
          ) : (
            <ul className="divide-y divide-line">
              {items.map((issue) => (
                <IssueRow key={issue.id} issue={issue} />
              ))}
            </ul>
          )
        }
      </QueryState>
    </Panel>
  );
}

function LatestUpdates() {
  const notifications = useNotifications('limit=5');
  return (
    <Panel title="Latest for you" seeAll="/notifications">
      <QueryState query={notifications}>
        {({ notifications: items }) =>
          items.length === 0 ? (
            <PanelNote>Assignments, replies and status changes will show up here.</PanelNote>
          ) : (
            <ul className="divide-y divide-line">
              {items.map((item) => (
                <NotificationItem key={item.id} item={item} />
              ))}
            </ul>
          )
        }
      </QueryState>
    </Panel>
  );
}

export function HomePage() {
  useTitle('Home');
  const { me } = useOutletContext();
  const projects = useProjects({ page: 1, archived: false });
  return (
    <div className="space-y-6">
      <h1 className="text-page wrap-anywhere">Hello, {me.name}</h1>
      <QueryState query={projects}>
        {({ projects: items }) =>
          items.length === 0 ? (
            <GettingStarted />
          ) : (
            <>
              <Numbers />
              <div className="grid items-start gap-6 xl:grid-cols-2">
                <UpNext />
                <LatestUpdates />
              </div>
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-section">Your projects</h2>
                  <Link
                    to="/projects"
                    className="inline-flex min-h-8 items-center text-small font-medium text-accent hover:underline"
                  >
                    All projects
                  </Link>
                </div>
                <ProjectCards projects={items.slice(0, 3)} />
              </section>
            </>
          )
        }
      </QueryState>
    </div>
  );
}
