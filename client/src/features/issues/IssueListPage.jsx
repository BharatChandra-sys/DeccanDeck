import { useEffect, useRef, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router';
import {
  Avatar,
  Button,
  buttonClass,
  EmptyState,
  inputClass,
  Pagination,
  QueryState,
  TimeAgo,
} from '../../components/ui.jsx';
import { formatDate } from '../../services/format.js';
import {
  isOverdue,
  Level,
  LEVELS,
  options,
  STATUSES_BY_STATE,
  StatusTrack,
} from './issueLabels.jsx';
import { useIssues } from './issueQueries.js';

const STATES = { open: 'Open', finished: 'Finished', all: 'All' };

const EMPTY = {
  open: ['No open issues', 'There is nothing left to fix. New reports will show up here.'],
  finished: ['No finished issues yet', 'Issues move here once they are resolved or closed.'],
  all: ['Nothing has been reported yet', 'Found a bug? Report it so the team can see it.'],
};

const isTyping = ({ tagName, isContentEditable }) =>
  isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(tagName);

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
  const input = useRef(null);
  useEffect(() => {
    const focusSearch = (event) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTyping(event.target)) return;
      event.preventDefault();
      input.current.focus();
    };
    document.addEventListener('keydown', focusSearch);
    return () => document.removeEventListener('keydown', focusSearch);
  }, []);
  useEffect(() => setText(value), [value]);
  useEffect(() => {
    if (text.trim() === value) return undefined;
    const timer = setTimeout(() => onSearch(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text, value, onSearch]);
  return (
    <div className="relative w-full sm:max-w-sm">
      <input
        ref={input}
        type="search"
        aria-label="Search by title"
        aria-keyshortcuts="/"
        placeholder="Search by title"
        maxLength={120}
        className={`peer ${inputClass}`}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {!text && (
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-sm border border-line px-1.5 text-xs text-muted peer-focus:hidden md:block"
        >
          /
        </kbd>
      )}
    </div>
  );
}

function StateTabs({ state, onChange }) {
  return (
    <div role="group" aria-label="Issue state" className="flex rounded-md border border-line bg-surface p-1">
      {Object.entries(STATES).map(([key, label]) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === state}
          onClick={() => onChange(key)}
          className={`min-h-8 rounded-sm px-3 text-sm font-medium ${
            key === state ? 'bg-accent-soft text-ink' : 'text-muted hover:text-ink'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function DueDate({ issue }) {
  if (!issue.dueDate) return null;
  if (!isOverdue(issue)) return `. Due ${formatDate(issue.dueDate)}`;
  return (
    <>
      . <span className="font-medium text-danger">Overdue, was due {formatDate(issue.dueDate)}</span>
    </>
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
            Reported by {issue.reporter?.name}, <TimeAgo value={issue.createdAt} />
            <DueDate issue={issue} />
          </span>
        </span>
        <span className="text-sm">
          <StatusTrack status={issue.status} />
        </span>
        <span className="text-sm">
          <span className="text-muted md:sr-only">Priority </span>
          <Level value={issue.priority} />
        </span>
        <span className="flex min-w-0 items-center gap-2 text-sm text-muted">
          {issue.assignee && <Avatar name={issue.assignee.name} />}
          <span className="truncate">{issue.assignee?.name ?? 'Unassigned'}</span>
        </span>
      </Link>
    </li>
  );
}

export function IssueListPage() {
  const { me, project } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const state = STATES[params.get('state')] ? params.get('state') : 'open';
  const isMine = params.get('assignee') === me.id;
  const isFiltered = [...params.keys()].some((key) => !['page', 'sort', 'state'].includes(key));

  const query = new URLSearchParams(params);
  if (state === 'all') query.delete('state');
  else query.set('state', state);
  const issues = useIssues(project.id, query.toString());

  const update = (changes) => {
    const next = new URLSearchParams(params);
    next.delete('page');
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  };

  const clearFilters = () =>
    update({ search: '', status: '', priority: '', severity: '', assignee: '', archived: '' });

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
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <StateTabs state={state} onChange={(next) => update({ state: next, status: '' })} />
        <button
          type="button"
          aria-pressed={isMine}
          onClick={() => update({ assignee: isMine ? '' : me.id })}
          className={`min-h-10 rounded-md border px-4 text-sm font-medium ${
            isMine ? 'border-accent bg-accent-soft' : 'border-line bg-surface hover:border-muted'
          }`}
        >
          Assigned to me
        </button>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:flex md:flex-wrap">
        <Filter label="Status" name="status" placeholder="Any status" {...filter}>
          {options(STATUSES_BY_STATE[state])}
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
        <Filter
          label="Show"
          name="archived"
          placeholder="Active issues"
          params={params}
          onChange={({ archived }) => update({ archived, state: archived && 'all', status: '' })}
        >
          <option value="true">Archived issues</option>
        </Filter>
        <Filter label="Sort" name="sort" {...filter}>
          {options(SORTS)}
        </Filter>
      </div>
      <QueryState query={issues}>
        {({ issues: items, pagination }) => (
          <div className={issues.isPlaceholderData ? 'opacity-60 transition-opacity' : ''}>
            <div className="mb-3 flex min-h-6 items-center gap-4 text-sm">
              <p role="status" className="text-muted">
                {pagination.total} {pagination.total === 1 ? 'issue' : 'issues'}
              </p>
              {isFiltered && items.length > 0 && (
                <button type="button" onClick={clearFilters} className="font-medium text-accent underline">
                  Clear filters
                </button>
              )}
            </div>
            {items.length === 0 ? (
              <EmptyState title={isFiltered ? 'No issues match these filters' : EMPTY[state][0]}>
                <p>{isFiltered ? 'Try fewer filters or a different word.' : EMPTY[state][1]}</p>
                {isFiltered && (
                  <Button variant="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                )}
              </EmptyState>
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
