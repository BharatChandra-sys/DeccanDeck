import { Navigate, useNavigate, useOutletContext } from 'react-router';
import { Button, cardClass, ErrorMessage, Field, fieldError } from '../../components/ui.jsx';
import { assignableMembers, canActAs } from '../projects/roles.js';
import { LEVELS, options } from './issueLabels.jsx';
import { LabelPicker } from './LabelChip.jsx';
import { useCreateIssue } from './issueQueries.js';

export function NewIssuePage() {
  const { project } = useOutletContext();
  const navigate = useNavigate();
  const createIssue = useCreateIssue(project.id);
  const errorFor = (field) => fieldError(createIssue.error, field);

  if (!canActAs(project, 'member')) return <Navigate to={`/projects/${project.id}/issues`} replace />;

  const submit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const { assignee, dueDate, ...fields } = Object.fromEntries(form);
    createIssue.mutate(
      {
        ...fields,
        assignee: assignee || null,
        dueDate: dueDate || null,
        labels: form.getAll('labels'),
      },
      { onSuccess: ({ issue }) => navigate(`/projects/${project.id}/issues/${issue.id}`) },
    );
  };

  return (
    <form onSubmit={submit} className={`${cardClass} max-w-3xl space-y-5 p-5 sm:p-6`}>
      <h2 className="text-section">Report an issue</h2>
      <Field
        label="What is going wrong?"
        name="title"
        placeholder="Login API returns HTTP 500"
        required
        minLength={3}
        maxLength={120}
        error={errorFor('title')}
      />
      <Field
        label="Details"
        name="description"
        as="textarea"
        rows={8}
        maxLength={5000}
        hint="Steps to reproduce it, what you expected, and what happened."
        error={errorFor('description')}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Severity"
          name="severity"
          as="select"
          defaultValue="MEDIUM"
          hint="How badly it affects the software."
        >
          {options(LEVELS)}
        </Field>
        <Field
          label="Priority"
          name="priority"
          as="select"
          defaultValue="MEDIUM"
          hint="How soon it should be fixed."
        >
          {options(LEVELS)}
        </Field>
        <Field label="Assignee" name="assignee" as="select" error={errorFor('assignee')}>
          <option value="">Unassigned</option>
          {assignableMembers(project).map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </Field>
        <Field label="Due date (optional)" name="dueDate" type="date" error={errorFor('dueDate')} />
      </div>
      {project.labels.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-small font-medium">Labels (optional)</legend>
          <LabelPicker labels={project.labels} />
        </fieldset>
      )}
      <ErrorMessage error={createIssue.error} />
      <div className="flex gap-3">
        <Button type="submit" disabled={createIssue.isPending}>
          Report issue
        </Button>
        <Button variant="secondary" onClick={() => navigate(`/projects/${project.id}/issues`)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
