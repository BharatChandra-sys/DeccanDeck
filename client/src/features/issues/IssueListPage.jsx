import { useEffect, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router';
import { buttonClass, inputClass, Pagination, QueryState } from '../../components/ui.jsx';
import { formatDate, formatDateTime } from '../../services/format.js';
import { Level, LEVELS, options, STATUSES, StatusTrack } from './issueLabels.jsx';
import { useIssues } from './issueQueries.js';

const SORTS = {
  '-createdAt': 'Newest first',
  createdAt: 'Oldest first',
  '-priority': 'Highest priority',
  priority: 'Lowest priority',
};

function Filter({ label, name, params, onChange, placeholder, children }) {
  return (
    <select
      aria-label={label}
      className={`${inputClass} md:w-auto`}
      value={params.get(name) ?? ''}
      onChange={(event) => onChange({ [name]: event.target.value })}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {children}
    </select>
  );
}

function SearchBox({ value, onSearch }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  useEffect(() => {
    if (text.trim() === value) return undefined;
    const timer = setTimeout(() => onSearch(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text]);
  return (
    <input
      type="search"
      aria-label="Search by title"
      placeholder="Search by title"
      maxLength={120}
      className={`${inputClass} sm:max-w-sm`}
      value={text}
      onChange={(event) => setText(event.target.value)}
    />
  );
}

function IssueRow({ issue }) {
  return (
    <li>
      <Link
        to={`/projects/${issue.projectId}/issues/${issue.id}`}
        className="group grid gap-x-6 gap-y-2 py-4 md:items-baseline md:grid-cols-[minmax(0,1fr)_9.5rem_5rem_9rem]"
      >
        <span className="min-w-0">
          <span className="font-medium wrap-anywhere group-hover:underline">{issue.title}</span>
          <span className="mt-1 block text-sm text-muted">
            Reported by {issue.reporter?.name}, {formatDateTime(issue.createdAt)}
            {issue.dueDate && `. Due ${formatDate(issue.dueDate)}`}
          </span>
        </span>
        <span className="text-sm">
          <StatusTrack status={issue.status} />
        </span>
        <span className="text-sm">
          <span className="text-muted md:sr-only">Priority </span>
          <Level value={issue.priority} />
        </span>
        <span className="truncate text-sm text-muted">{issue.assignee?.name ?? 'Unassigned'}</span>
      </Link>
    </li>
  );
}

export function IssueListPage() {
  const { project } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const issues = useIssues(project.id, params.toString());
  const isFiltered = [...params.keys()].some((key) => !['page', 'sort'].includes(key));

  const update = (changes) => {
    const next = new URLSearchParams(params);
    next.delete('page');
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  };

  const filter = { params, onChange: update };
  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-3">
        <SearchBox value={params.get('search') ?? ''} onSearch={(search) => update({ search })} />
        {!project.archivedAt && (
          <Link to="new" className={`${buttonClass()} shrink-0`}>
            Report issue
          </Link>
        )}
      </div>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:flex md:flex-wrap">
        <Filter label="Status" name="status" placeholder="Any status" {...filter}>
          {options(STATUSES)}
        </Filter>
        <Filter label="Priority" name="priority" placeholder="Any priority" {...filter}>
          {options(LEVELS)}
        </Filter>
        <Filter label="Severity" name="severity" placeholder="Any severity" {...filter}>
          {options(LEVELS)}
        </Filter>
        <Filter label="Assignee" name="assignee" placeholder="Anyone" {...filter}>
          <option value="unassigned">Unassigned</option>
          {project.members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </Filter>
        <Filter label="Show" name="archived" placeholder="Active issues" {...filter}>
          <option value="true">Archived issues</option>
        </Filter>
        <Filter label="Sort" name="sort" {...filter}>
          {options(SORTS)}
        </Filter>
      </div>
      <QueryState query={issues}>
        {({ issues: items, pagination }) => (
          <div className={issues.isPlaceholderData ? 'opacity-60 transition-opacity' : ''}>
            <p role="status" className="mb-3 text-sm text-muted">
              {pagination.total} {pagination.total === 1 ? 'issue' : 'issues'}
            </p>
            {items.length === 0 ? (
              <p className="border-y border-line py-10 text-muted">
                {isFiltered ? 'No issues match these filters.' : 'Nothing has been reported yet.'}
              </p>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {items.map((issue) => (
                  <IssueRow key={issue.id} issue={issue} />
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
    </>
  );
}
