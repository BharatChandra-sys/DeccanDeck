import { Link, useSearchParams } from 'react-router';
import { Icon } from '../../components/Icon.jsx';
import {
  buttonClass,
  EmptyState,
  Pagination,
  QueryState,
  Segments,
} from '../../components/ui.jsx';
import { useTitle } from '../../services/useTitle.js';
import { ProjectCards } from './ProjectCards.jsx';
import { useProjects } from './projectQueries.js';

export function ProjectsPage() {
  useTitle('Projects');
  const [params, setParams] = useSearchParams();
  const archived = params.get('archived') === 'true';
  const page = Number(params.get('page')) || 1;
  const projects = useProjects({ page, archived });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-page">Projects</h1>
        <Link to="/projects/new" className={buttonClass()}>
          <Icon name="plus" className="size-4" />
          New project
        </Link>
      </div>
      <div className="flex">
        <Segments
          label="Show"
          options={{ active: 'Active', archived: 'Archived' }}
          value={archived ? 'archived' : 'active'}
          onChange={(next) => setParams(next === 'archived' ? { archived: true } : {})}
        />
      </div>
      <QueryState query={projects}>
        {({ projects: items, pagination }) => (
          <>
            {items.length > 0 && <ProjectCards projects={items} />}
            {items.length === 0 && archived && (
              <EmptyState title="No archived projects">
                <p>
                  Archived projects are kept here. You can still read them, and the owner can
                  restore them.
                </p>
              </EmptyState>
            )}
            {items.length === 0 && !archived && (
              <EmptyState title="You are not in any project yet">
                <p>
                  A project holds the issues for one app or team. Create your own, or ask a project
                  owner to add you using the email you signed up with.
                </p>
                <Link to="/projects/new" className={buttonClass('secondary')}>
                  Create your first project
                </Link>
              </EmptyState>
            )}
            <Pagination
              pagination={pagination}
              onChange={(next) => setParams({ ...(archived && { archived }), page: next })}
            />
          </>
        )}
      </QueryState>
    </div>
  );
}
