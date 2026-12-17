import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import {
  Button,
  EmptyState,
  ErrorMessage,
  Field,
  fieldError,
  Pagination,
  QueryState,
} from '../../components/ui.jsx';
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
    <form onSubmit={submit} className="mb-10 max-w-lg space-y-5 border-l-2 border-accent pl-5">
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
          <Button onClick={() => setIsCreating(true)}>New project</Button>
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
              <ul className="divide-y divide-line border-y border-line">
                {items.map((project) => (
                  <li key={project.id}>
                    <Link
                      to={`/projects/${project.id}`}
                      className="group flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4"
                    >
                      <span className="min-w-0 basis-full sm:basis-2/3">
                        <span className="font-medium group-hover:underline">{project.name}</span>
                        {project.description && (
                          <span className="mt-1 line-clamp-2 block text-sm text-muted">
                            {project.description}
                          </span>
                        )}
                      </span>
                      <span className="text-sm text-muted">
                        {project.role === 'owner' ? 'Owner' : 'Member'}, {project.memberCount}{' '}
                        {project.memberCount === 1 ? 'person' : 'people'}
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
