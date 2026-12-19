import { useNavigate } from 'react-router';
import { Button, cardClass, ErrorMessage, Field, fieldError } from '../../components/ui.jsx';
import { useTitle } from '../../services/useTitle.js';
import { useCreateProject } from './projectQueries.js';

export function NewProjectPage() {
  useTitle('New project');
  const navigate = useNavigate();
  const createProject = useCreateProject();

  const submit = (event) => {
    event.preventDefault();
    createProject.mutate(Object.fromEntries(new FormData(event.currentTarget)), {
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
