import { useEffect, useRef, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router';
import { Icon } from '../../components/Icon.jsx';
import {
  Button,
  cardClass,
  EmptyState,
  inputClass,
  Pagination,
  QueryState,
} from '../../components/ui.jsx';
import { LEVELS, options, STATUSES_BY_STATE } from './issueLabels.jsx';
import { useIssues } from './issueQueries.js';
import { IssueRow } from './IssueRow.jsx';

const STATES = { open: 'Open', finished: 'Finished', all: 'All' };

const EMPTY = {
  open: ['No open issues', 'There is nothing left to fix. New reports will show up here.'],
  finished: ['No finished issues yet', 'Issues move here once they are resolved or closed.'],
  all: ['Nothing has been reported yet', 'Found a bug? Report it so the team can see it.'],
};

const FILTERS = ['status', 'priority', 'severity', 'assignee', 'archived'];

const toggleClass = (isOn) =>
  `inline-flex min-h-10 items-center gap-2 rounded-md border px-3 text-sm font-medium ${
    isOn ? 'border-accent bg-accent-soft' : 'border-line bg-surface hover:border-muted'
  }`;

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
      className={inputClass}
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
    <div className="relative w-full sm:w-72">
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

export function IssueListPage() {
  const { me, project } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const state = STATES[params.get('state')] ? params.get('state') : 'open';
  const isMine = params.get('assignee') === me.id;
  const isFiltered = [...params.keys()].some((key) => !['page', 'sort', 'state'].includes(key));

  const filterCount = FILTERS.filter(
    (name) => params.has(name) && !(name === 'assignee' && isMine),
  ).length;
  const [showFilters, setShowFilters] = useState(filterCount > 0);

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
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBox value={params.get('search') ?? ''} onSearch={(search) => update({ search })} />
        <StateTabs state={state} onChange={(next) => update({ state: next, status: '' })} />
        <button
          type="button"
          aria-pressed={isMine}
          onClick={() => update({ assignee: isMine ? '' : me.id })}
          className={toggleClass(isMine)}
        >
          <Icon name="person" className="size-4" />
          Assigned to me
        </button>
        <button
          type="button"
          aria-expanded={showFilters}
          aria-controls="issue-filters"
          onClick={() => setShowFilters(!showFilters)}
          className={toggleClass(filterCount > 0)}
        >
          <Icon name="filter" className="size-4" />
          Filters{filterCount > 0 && ` (${filterCount})`}
        </button>
        <div className="w-44 max-w-full sm:ml-auto">
          <Filter label="Sort" name="sort" {...filter}>
            {options(SORTS)}
          </Filter>
        </div>
      </div>
      {showFilters && (
        <div
          id="issue-filters"
          className={`${cardClass} mb-4 grid grid-cols-2 gap-3 p-4 md:grid-cols-5`}
        >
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
        </div>
      )}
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
              <ul className={`${cardClass} divide-y divide-line overflow-hidden`}>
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
