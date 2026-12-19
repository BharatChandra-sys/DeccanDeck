import { useNavigate, useSearchParams } from 'react-router';
import { Button, cardClass, ErrorMessage, Field, fieldError } from '../../components/ui.jsx';
import { useTitle } from '../../services/useTitle.js';
import { useOrganisations } from '../organisations/organisationQueries.js';
import { useCreateProject } from './projectQueries.js';

export function NewProjectPage() {
  useTitle('New project');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const createProject = useCreateProject();
  const organisations = (useOrganisations().data ?? []).filter(({ role }) => role !== 'guest');

  const submit = (event) => {
    event.preventDefault();
    const { organisation, ...input } = Object.fromEntries(new FormData(event.currentTarget));
    createProject.mutate({ ...input, ...(organisation && { organisation }) }, {
      onSuccess: ({ project }) => navigate(`/projects/${project.id}`),
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-page">New project</h1>
      <form onSubmit={submit} className={`${cardClass} space-y-5 p-5 sm:p-6`}>
        <Field
          label="Name"
          name="name"
          required
          minLength={3}
          maxLength={100}
          autoFocus
          hint="Usually the name of the app or the team."
          error={fieldError(createProject.error, 'name')}
        />
        <Field
          label="Description (optional)"
          name="description"
          as="textarea"
          rows={4}
          maxLength={1000}
          error={fieldError(createProject.error, 'description')}
        />
        {organisations.length > 0 && (
          <Field
            key={organisations.length}
            label="Belongs to"
            name="organisation"
            as="select"
            defaultValue={params.get('organisation') ?? ''}
            hint="This can't be changed later. The organisation's owner and admins can manage its projects."
            error={fieldError(createProject.error, 'organisation')}
          >
            <option value="">Only me and the people I add</option>
            {organisations.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Field>
        )}
        <p className="text-small text-muted">
          You will own this project. You can add your team after it is created.
        </p>
        <ErrorMessage error={createProject.error} />
        <div className="flex gap-3">
          <Button type="submit" disabled={createProject.isPending}>
            Create project
          </Button>
          <Button variant="secondary" onClick={() => navigate('/projects')}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
