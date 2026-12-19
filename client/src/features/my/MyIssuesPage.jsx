import { useSearchParams } from 'react-router';
import {
  cardClass,
  EmptyState,
  inputClass,
  Pagination,
  QueryState,
  Segments,
} from '../../components/ui.jsx';
import { useTitle } from '../../services/useTitle.js';
import { options, SORTS, STATES } from '../issues/issueLabels.jsx';
import { IssueRow } from '../issues/IssueRow.jsx';
import { useMyIssues } from './myQueries.js';

const RELATIONS = { assignee: 'Assigned to me', reporter: 'Reported by me' };
const EMPTY = {
  assignee: 'When someone assigns an issue to you, in any project, it shows up here.',
  reporter: 'Issues you report, in any project, show up here so you can follow them.',
};

export function MyIssuesPage() {
  useTitle('My issues');
  const [params, setParams] = useSearchParams();
  const pick = (key, choices, fallback) => (choices[params.get(key)] ? params.get(key) : fallback);
  const relation = pick('relation', RELATIONS, 'assignee');
  const state = pick('state', STATES, 'open');
  const sort = pick('sort', SORTS, '-priority');
  const page = Number(params.get('page')) || 1;

  const query = new URLSearchParams({ relation, sort, page });
  if (state !== 'all') query.set('state', state);
  const issues = useMyIssues(query.toString());

  const update = (changes) =>
    setParams({ relation, state, sort, ...changes }, { replace: !changes.page });

  return (
    <div className="space-y-6">
      <h1 className="text-page">My issues</h1>
      <div className="flex flex-wrap items-center gap-3">
        <Segments
          label="Which issues"
          options={RELATIONS}
          value={relation}
          onChange={(next) => update({ relation: next })}
        />
        <Segments
          label="Issue state"
          options={STATES}
          value={state}
          onChange={(next) => update({ state: next })}
        />
        <div className="w-44 max-w-full sm:ml-auto">
          <select
            aria-label="Sort"
            className={inputClass}
            value={sort}
            onChange={(event) => update({ sort: event.target.value })}
          >
            {options(SORTS)}
          </select>
        </div>
      </div>
      <QueryState query={issues}>
        {({ issues: items, pagination }) => (
          <div className={issues.isPlaceholderData ? 'opacity-60' : ''}>
            {items.length === 0 ? (
              <EmptyState title="No issues here">
                <p>{EMPTY[relation]}</p>
              </EmptyState>
            ) : (
              <ul className={`${cardClass} divide-y divide-line overflow-hidden`}>
                {items.map((issue) => (
                  <IssueRow key={issue.id} issue={issue} />
                ))}
              </ul>
            )}
            <Pagination pagination={pagination} onChange={(next) => update({ page: next })} />
          </div>
        )}
      </QueryState>
    </div>
  );
}
