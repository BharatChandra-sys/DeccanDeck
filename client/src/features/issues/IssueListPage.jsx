import { useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router';
import { Icon } from '../../components/Icon.jsx';
import {
  Button,
  cardClass,
  EmptyState,
  inputClass,
  Pagination,
  QueryState,
  Segments,
} from '../../components/ui.jsx';
import { formatDate } from '../../services/format.js';
import { LEVELS, options, SORTS, STATES, STATUSES_BY_STATE } from './issueLabels.jsx';
import { useIssues } from './issueQueries.js';
import { IssueRow } from './IssueRow.jsx';
import { SearchBox } from './SearchBox.jsx';

const EMPTY = {
  open: ['No open issues', 'There is nothing left to fix. New reports will show up here.'],
  finished: ['No finished issues yet', 'Issues move here once they are resolved or closed.'],
  all: ['Nothing has been reported yet', 'Found a bug? Report it so the team can see it.'],
};

const FILTERS = ['status', 'priority', 'severity', 'assignee', 'label', 'archived'];

const toggleClass = (isOn) =>
  `inline-flex min-h-10 items-center gap-2 rounded-md border px-3 text-small font-medium ${
    isOn ? 'border-accent bg-accent-soft' : 'border-line bg-surface hover:border-edge'
  }`;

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

  const clearFilters = () => setParams({ state }, { replace: true });

  const filter = { params, onChange: update };
  return (
    <>
      <h2 className="sr-only">Issues</h2>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBox
          label="Search by title"
          value={params.get('search') ?? ''}
          onSearch={(search) => update({ search })}
        />
        <Segments
          label="Issue state"
          options={STATES}
          value={state}
          onChange={(next) => update({ state: next, status: '' })}
        />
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
          className={`${cardClass} mb-4 grid grid-cols-2 gap-3 p-4 md:grid-cols-3 xl:grid-cols-6`}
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
          <Filter label="Label" name="label" placeholder="Any label" {...filter}>
            {project.labels.map((label) => (
              <option key={label.id} value={label.id}>
                {label.name}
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
            <div className="mb-3 flex min-h-6 items-center gap-4 text-small">
              <p role="status" className="text-muted">
                {pagination.total} {pagination.total === 1 ? 'issue' : 'issues'}
                {params.has('dueFrom') && ` due ${formatDate(params.get('dueFrom'))}`}
              </p>
              {isFiltered && items.length > 0 && (
                <button type="button" onClick={clearFilters} className="min-h-6 font-medium text-accent underline">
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
                  <IssueRow key={issue.id} issue={issue} labels={project.labels} />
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
