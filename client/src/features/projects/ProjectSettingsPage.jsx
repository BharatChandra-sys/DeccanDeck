import { useNavigate, useOutletContext } from 'react-router';
import {
  Avatar,
  Button,
  cardClass,
  ConfirmButton,
  ErrorMessage,
  Field,
  fieldError,
} from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { useProjectAction } from './projectQueries.js';

function Members({ project, canManage }) {
  const path = `/projects/${project.id}/members`;
  const addMember = useProjectAction(
    project.id,
    (email) => api.post(path, { email }),
    'Member added',
  );
  const removeMember = useProjectAction(
    project.id,
    (userId) => api.delete(`${path}/${userId}`),
    'Member removed',
  );

  const add = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    addMember.mutate(new FormData(form).get('email'), { onSuccess: () => form.reset() });
  };

  return (
    <section className={`${cardClass} p-5 sm:p-6`}>
      <h2 className="text-lg font-semibold">Members</h2>
      <ul className="mt-4 divide-y divide-line">
        {project.members.map((member) => (
          <li key={member.id} className="flex items-center justify-between gap-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={member.name} />
              <div className="min-w-0">
                <p className="font-medium wrap-anywhere">{member.name}</p>
                <p className="truncate text-sm text-muted">{member.email}</p>
              </div>
            </div>
            {member.role === 'owner' ? (
              <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium">Owner</span>
            ) : (
              canManage && (
                <ConfirmButton
                  aria-label={`Remove ${member.name}`}
                  disabled={removeMember.isPending}
                  title={`Remove ${member.name}?`}
                  message="They will lose access to this project, and their open issues will be unassigned."
                  confirmLabel="Remove member"
                  onConfirm={() => removeMember.mutate(member.id)}
                >
                  Remove
                </ConfirmButton>
              )
            )}
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <ErrorMessage error={removeMember.error} />
      </div>
      {canManage && (
        <form onSubmit={add} className="mt-6 space-y-4">
          <Field
            label="Add someone by email"
            name="email"
            type="email"
            required
            hint="They need a DeccanDesk account first."
            error={fieldError(addMember.error, 'email')}
          />
          <ErrorMessage error={addMember.error} />
          <Button type="submit" variant="secondary" disabled={addMember.isPending}>
            Add member
          </Button>
        </form>
      )}
    </section>
  );
}

function Details({ project }) {
  const navigate = useNavigate();
  const path = `/projects/${project.id}`;
  const update = useProjectAction(
    project.id,
    (changes) => api.patch(path, changes),
    'Changes saved',
  );
  const archive = useProjectAction(
    project.id,
    () => api.post(`${path}/archive`),
    'Project archived',
  );

  const save = (event) => {
    event.preventDefault();
    update.mutate(Object.fromEntries(new FormData(event.currentTarget)));
  };

  return (
    <section className={`${cardClass} p-5 sm:p-6`}>
      <h2 className="text-lg font-semibold">Project details</h2>
      <form onSubmit={save} className="mt-4 space-y-5">
        <Field
          label="Name"
          name="name"
          defaultValue={project.name}
          required
          minLength={3}
          maxLength={100}
          error={fieldError(update.error, 'name')}
        />
        <Field
          label="Description"
          name="description"
          as="textarea"
          rows={4}
          maxLength={1000}
          defaultValue={project.description}
          error={fieldError(update.error, 'description')}
        />
        <ErrorMessage error={update.error} />
        <Button type="submit" disabled={update.isPending}>
          Save changes
        </Button>
      </form>
      <div className="mt-10 border-t border-line pt-6">
        <p className="mb-4 text-sm text-muted">
          Archiving makes the project read-only for everyone. There is no way to undo it yet.
        </p>
        <ErrorMessage error={archive.error} />
        <ConfirmButton
          disabled={archive.isPending}
          title={`Archive ${project.name}?`}
          message="Everyone will still be able to read it, but nobody can change it. This cannot be undone."
          confirmLabel="Yes, archive it"
          onConfirm={() => archive.mutate(undefined, { onSuccess: () => navigate('/') })}
        >
          Archive project
        </ConfirmButton>
      </div>
    </section>
  );
}

export function ProjectSettingsPage() {
  const { project } = useOutletContext();
  const canManage = project.role === 'owner' && !project.archivedAt;
  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <Members project={project} canManage={canManage} />
      {canManage && <Details project={project} />}
    </div>
  );
}
