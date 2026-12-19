import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link, useOutletContext, useSearchParams } from 'react-router';
import { Icon } from '../../components/Icon.jsx';
import { Button, cardClass, QueryState } from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { formatDate, today } from '../../services/format.js';
import { isOverdue, StatusIcon, STATUSES } from './issueLabels.jsx';

const DAY_MS = 86_400_000;
const PER_DAY = 3;
const MAX_PAGES = 4;
const monthName = new Intl.DateTimeFormat(undefined, {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' });
const toKey = (time) => new Date(time).toISOString().slice(0, 10);

const shiftMonth = (month, by) => {
  const [year, number] = month.split('-').map(Number);
  return toKey(Date.UTC(year, number - 1 + by, 1)).slice(0, 7);
};

// Whole weeks, from Monday to Sunday, that cover the month.
function daysOf(month) {
  const first = Date.parse(`${month}-01`);
  const last = Date.parse(`${shiftMonth(month, 1)}-01`) - DAY_MS;
  const start = first - ((new Date(first).getUTCDay() + 6) % 7) * DAY_MS;
  const end = last + ((7 - new Date(last).getUTCDay()) % 7) * DAY_MS;
  return Array.from({ length: (end - start) / DAY_MS + 1 }, (_, index) =>
    toKey(start + index * DAY_MS),
  );
}

async function fetchDueIssues(projectId, from, to) {
  const issues = [];
  for (let page = 1; ; page += 1) {
    const result = await api.get(
      `/projects/${projectId}/issues?dueFrom=${from}&dueTo=${to}&sort=dueDate&limit=50&page=${page}`,
    );
    issues.push(...result.issues);
    const { total, totalPages } = result.pagination;
    if (page >= Math.min(totalPages, MAX_PAGES)) return { issues, hidden: total - issues.length };
  }
}

function DueIssue({ issue }) {
  const overdue = isOverdue(issue);
  return (
    <Link
      to={`/projects/${issue.projectId}/issues/${issue.id}`}
      title={`${issue.title} (${STATUSES[issue.status]})`}
      className={`flex min-h-10 items-center gap-1.5 rounded-sm bg-raised px-2 text-small hover:underline md:min-h-6 md:px-1.5 md:text-caption ${
        overdue ? 'font-medium text-danger' : ''
      }`}
    >
      <StatusIcon status={issue.status} />
      <span className="truncate">{issue.title}</span>
      <span className="sr-only">
        ({STATUSES[issue.status]}
        {overdue && ', overdue'})
      </span>
    </Link>
  );
}

function MonthGrid({ days, month, byDay, projectId }) {
  return (
    <div className={`${cardClass} hidden overflow-hidden md:block`}>
      <div aria-hidden="true" className="grid grid-cols-7 border-b border-line">
        {days.slice(0, 7).map((day) => (
          <p key={day} className="px-2.5 py-2 text-caption font-medium text-muted">
            {weekday.format(new Date(day))}
          </p>
        ))}
      </div>
      <ol className="-mr-px -mb-px grid grid-cols-7">
        {days.map((day) => {
          const issues = byDay.get(day) ?? [];
          const isToday = day === today();
          return (
            <li key={day} className="min-h-28 min-w-0 space-y-1 border-r border-b border-line p-1.5">
              <time
                dateTime={day}
                aria-current={isToday ? 'date' : undefined}
                className={`flex size-6 items-center justify-center rounded-full text-caption tabular-nums ${
                  isToday ? 'bg-accent-fill font-semibold text-on-accent' : ''
                } ${!isToday && !day.startsWith(month) ? 'text-muted' : ''}`}
              >
                <span aria-hidden="true">{Number(day.slice(8))}</span>
                <span className="sr-only">{formatDate(day)}</span>
              </time>
              {issues.slice(0, PER_DAY).map((issue) => (
                <DueIssue key={issue.id} issue={issue} />
              ))}
              {issues.length > PER_DAY && (
                <Link
                  to={`/projects/${projectId}/issues?state=all&dueFrom=${day}&dueTo=${day}`}
                  className="flex min-h-6 items-center px-1.5 text-caption font-medium text-accent hover:underline"
                >
                  {issues.length - PER_DAY} more
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function DayList({ days, month, byDay }) {
  return (
    <ol className="space-y-5 md:hidden">
      {days
        .filter((day) => day.startsWith(month) && byDay.has(day))
        .map((day) => (
          <li key={day}>
            <h3 className="mb-2 text-card">{formatDate(day)}</h3>
            <div className="space-y-2">
              {byDay.get(day).map((issue) => (
                <DueIssue key={issue.id} issue={issue} />
              ))}
            </div>
          </li>
        ))}
    </ol>
  );
}

export function CalendarPage() {
  const { project } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const thisMonth = today().slice(0, 7);
  const asked = params.get('month') ?? '';
  const month = /^20\d{2}-(0[1-9]|1[0-2])$/.test(asked) ? asked : thisMonth;
  const days = daysOf(month);
  const query = useQuery({
    queryKey: ['issues', project.id, 'calendar', month],
    queryFn: () => fetchDueIssues(project.id, days[0], days.at(-1)),
    placeholderData: keepPreviousData,
  });
  const go = (by) => setParams({ month: shiftMonth(month, by) });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 aria-live="polite" className="text-section">
          {monthName.format(new Date(`${month}-01`))}
        </h2>
        <div className="flex gap-2">
          <Button variant="secondary" disabled={month === thisMonth} onClick={() => setParams({})}>
            This month
          </Button>
          <Button variant="secondary" aria-label="Previous month" onClick={() => go(-1)}>
            <Icon name="back" className="size-4" />
          </Button>
          <Button variant="secondary" aria-label="Next month" onClick={() => go(1)}>
            <Icon name="back" className="size-4 rotate-180" />
          </Button>
        </div>
      </div>
      <QueryState query={query}>
        {({ issues, hidden }) => {
          const byDay = new Map();
          for (const issue of issues) {
            byDay.set(issue.dueDate, [...(byDay.get(issue.dueDate) ?? []), issue]);
          }
          return (
            <div className={`space-y-4 ${query.isPlaceholderData ? 'opacity-60' : ''}`}>
              <MonthGrid days={days} month={month} byDay={byDay} projectId={project.id} />
              <DayList days={days} month={month} byDay={byDay} />
              {!issues.some((issue) => issue.dueDate.startsWith(month)) && (
                <p className="text-small text-muted">
                  No issues are due this month. Set a due date on an issue and it will show up here.
                </p>
              )}
              {hidden > 0 && (
                <p className="text-small text-muted">
                  {hidden} more issues are due in this period. Use the issue list to see them all.
                </p>
              )}
            </div>
          );
        }}
      </QueryState>
    </div>
  );
}
