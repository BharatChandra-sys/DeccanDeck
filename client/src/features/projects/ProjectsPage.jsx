import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import {
  Button,
  cardClass,
  EmptyState,
  ErrorMessage,
  Field,
  fieldError,
  Pagination,
  QueryState,
} from '../../components/ui.jsx';
import { Icon } from '../../components/Icon.jsx';
import { ROLES } from './roles.js';
import { useCreateProject, useProjects } from './projectQueries.js';

function NewProjectForm({ onCancel }) {
  const navigate = useNavigate();
  const createProject = useCreateProject();

  const submit = (event) => {
    event.preventDefault();
    createProject.mutate(Object.fromEntries(new FormData(event.currentTarget)), {
      onSuccess: ({ project }) => navigate(`/projects/${project.id}`),
    });
  };

  return (
    <form onSubmit={submit} className={`${cardClass} mb-8 max-w-xl space-y-5 p-5 sm:p-6`}>
      <h2 className="text-lg font-semibold">New project</h2>
      <Field
        label="Name"
        name="name"
        required
        minLength={3}
        maxLength={100}
        autoFocus
        error={fieldError(createProject.error, 'name')}
      />
      <Field
        label="Description (optional)"
        name="description"
        as="textarea"
        rows={3}
        maxLength={1000}
        error={fieldError(createProject.error, 'description')}
      />
      <ErrorMessage error={createProject.error} />
      <div className="flex gap-3">
        <Button type="submit" disabled={createProject.isPending}>
          Create project
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function ProjectsPage() {
  const [isCreating, setIsCreating] = useState(false);
  const [params, setParams] = useSearchParams();
  const archived = params.get('archived') === 'true';
  const page = Number(params.get('page')) || 1;
  const projects = useProjects({ page, archived });

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">
          {archived ? 'Archived projects' : 'Your projects'}
        </h1>
        {!archived && !isCreating && (
          <Button onClick={() => setIsCreating(true)}>
            <Icon name="plus" className="size-4" />
            New project
          </Button>
        )}
      </div>
      {isCreating && !archived && <NewProjectForm onCancel={() => setIsCreating(false)} />}
      <QueryState query={projects}>
        {({ projects: items, pagination }) => (
          <>
            {items.length === 0 && archived && (
              <EmptyState title="No archived projects">
                <p>Projects you archive are kept here so you can still read them.</p>
              </EmptyState>
            )}
            {items.length === 0 && !archived && !isCreating && (
              <EmptyState title="You are not in any project yet">
                <p>
                  A project holds the issues for one app or team. Create your own, or ask a project
                  owner to add you using the email you signed up with.
                </p>
                <Button variant="secondary" onClick={() => setIsCreating(true)}>
                  Create your first project
                </Button>
              </EmptyState>
            )}
            {items.length > 0 && (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((project) => (
                  <li key={project.id}>
                    <Link
                      to={`/projects/${project.id}`}
                      className={`${cardClass} group flex h-full flex-col gap-4 p-5 hover:border-muted`}
                    >
                      <span className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent"
                        >
                          <Icon name="projects" />
                        </span>
                        <span className="min-w-0 pt-2 font-semibold wrap-anywhere group-hover:underline">
                          {project.name}
                        </span>
                      </span>
                      <span className="line-clamp-2 text-sm text-muted">
                        {project.description || 'No description.'}
                      </span>
                      <span className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4 text-sm text-muted">
                        <span className="flex items-center gap-2">
                          <Icon name="members" className="size-4" />
                          {project.memberCount} {project.memberCount === 1 ? 'person' : 'people'}
                        </span>
                        {ROLES[project.role]}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Pagination
              pagination={pagination}
              onChange={(next) => setParams({ ...(archived && { archived }), page: next })}
            />
          </>
        )}
      </QueryState>
      <p className="mt-8 text-sm">
        <Link to={archived ? '/' : '/?archived=true'} className="text-muted underline">
          {archived ? 'Back to active projects' : 'Show archived projects'}
        </Link>
      </p>
    </>
  );
}
