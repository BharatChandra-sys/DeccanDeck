import { Link, useOutletContext, useSearchParams } from 'react-router';
import {
  buttonClass,
  EmptyState,
  Pagination,
  QueryState,
  Segments,
} from '../../components/ui.jsx';
import { ProjectCards } from '../projects/ProjectCards.jsx';
import { useOrganisationProjects } from './organisationQueries.js';
import { canManagePeople } from './organisationRoles.js';

export function OrganisationProjectsPage() {
  const { organisation } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const archived = params.get('archived') === 'true';
  const page = Number(params.get('page')) || 1;
  const projects = useOrganisationProjects(organisation.id, { page, archived });
  const canCreate = organisation.role !== 'guest';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Segments
          label="Show"
          options={{ active: 'Active', archived: 'Archived' }}
          value={archived ? 'archived' : 'active'}
          onChange={(next) => setParams(next === 'archived' ? { archived: true } : {})}
        />
        {canCreate && (
          <Link to={`/projects/new?organisation=${organisation.id}`} className={buttonClass()}>
            New project
          </Link>
        )}
      </div>
      <p className="text-small text-muted">
        {canManagePeople(organisation)
          ? 'You see every project in this organisation, because you help manage it.'
          : 'You see the projects you have been added to.'}
      </p>
      <QueryState query={projects}>
        {({ projects: items, pagination }) => (
          <>
            {items.length > 0 ? (
              <ProjectCards projects={items} />
            ) : (
              <EmptyState title={archived ? 'No archived projects' : 'No projects here yet'}>
                <p>
                  {canCreate
                    ? 'Create one for each app, website or client you look after.'
                    : 'Ask the person who invited you to add you to a project.'}
                </p>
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
