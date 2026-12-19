import { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Icon } from '../../components/Icon.jsx';
import { cardClass, EmptyState, Pagination, QueryState } from '../../components/ui.jsx';
import { useTitle } from '../../services/useTitle.js';
import { IssueRow } from '../issues/IssueRow.jsx';
import { SearchBox } from '../issues/SearchBox.jsx';
import { useSearch } from './myQueries.js';

function ProjectMatches({ projects }) {
  return (
    <section className="space-y-3">
      <h2 className="text-section">Projects</h2>
      <ul className={`${cardClass} divide-y divide-line overflow-hidden`}>
        {projects.map((project) => (
          <li key={project.id}>
            <Link
              to={`/projects/${project.id}`}
              className="flex items-center gap-3 px-4 py-3 hover:bg-raised sm:px-5"
            >
              <Icon name="projects" className="size-5 text-muted" />
              <span className="min-w-0 text-small">
                <span className="block font-medium wrap-anywhere">{project.name}</span>
                {project.archivedAt && <span className="text-muted">Archived</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SearchPage() {
  useTitle('Search');
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const page = Number(params.get('page')) || 1;
  const isReady = q.length >= 2;
  const results = useSearch(new URLSearchParams({ q, page }).toString(), isReady);
  const search = useCallback(
    (text) => setParams(text ? { q: text } : {}, { replace: true }),
    [setParams],
  );

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-page">Search</h1>
      <SearchBox
        label="Search projects and issues"
        value={q}
        onSearch={search}
        className="w-full"
        autoFocus
      />
      {!isReady ? (
        <p className="text-small text-muted">
          Type at least two letters. This looks through the names of your projects and the titles of
          their issues.
        </p>
      ) : (
        <QueryState query={results}>
          {({ projects, issues, pagination }) =>
            projects.length + issues.length === 0 ? (
              <EmptyState title={`Nothing found for "${q}"`}>
                <p>Try a shorter word or a different spelling.</p>
              </EmptyState>
            ) : (
              <div className={`space-y-6 ${results.isPlaceholderData ? 'opacity-60' : ''}`}>
                {projects.length > 0 && page === 1 && <ProjectMatches projects={projects} />}
                {issues.length > 0 && (
                  <section className="space-y-3">
                    <h2 className="text-section">
                      Issues <span className="font-normal text-muted">({pagination.total})</span>
                    </h2>
                    <ul className={`${cardClass} divide-y divide-line overflow-hidden`}>
                      {issues.map((issue) => (
                        <IssueRow key={issue.id} issue={issue} />
                      ))}
                    </ul>
                    <Pagination
                      pagination={pagination}
                      onChange={(next) => setParams({ q, page: next })}
                    />
                  </section>
                )}
              </div>
            )
          }
        </QueryState>
      )}
    </div>
  );
}
