import { useNavigate, useSearchParams } from 'react-router';
import {
  Button,
  cardClass,
  ErrorMessage,
  Field,
  fieldError,
  Loading,
  QueryState,
} from '../../components/ui.jsx';
import { useTitle } from '../../services/useTitle.js';
import { useOrganisations } from '../organisations/organisationQueries.js';
import { useCreateProject } from './projectQueries.js';

function NewProjectForm({ organisations, chosen }) {
  const navigate = useNavigate();
  const createProject = useCreateProject();

  const submit = (event) => {
    event.preventDefault();
    const { organisation, ...input } = Object.fromEntries(new FormData(event.currentTarget));
    createProject.mutate({ ...input, ...(organisation && { organisation }) }, {
      onSuccess: ({ project }) => navigate(`/projects/${project.id}`),
    });
  };

  return (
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
          label="Belongs to"
          name="organisation"
          as="select"
          defaultValue={chosen}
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
  );
}

export function NewProjectPage() {
  useTitle('New project');
  const [params] = useSearchParams();
  const chosen = params.get('organisation') ?? '';
  const organisations = useOrganisations();
  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-page">New project</h1>
      {/* The form waits for the list, so a project never ends up outside its organisation. */}
      <QueryState query={organisations}>
        {(items) => {
          const allowed = items.filter(({ role }) => role !== 'guest');
          const isMissing = chosen && !allowed.some(({ id }) => id === chosen);
          if (isMissing && organisations.isFetching) return <Loading />;
          return <NewProjectForm organisations={allowed} chosen={isMissing ? '' : chosen} />;
        }}
      </QueryState>
    </div>
  );
}
