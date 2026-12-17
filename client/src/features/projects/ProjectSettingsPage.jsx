import { useNavigate, useOutletContext } from 'react-router';
import {
  Avatar,
  Button,
  cardClass,
  ConfirmButton,
  ErrorMessage,
  Field,
  fieldError,
  inputClass,
} from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { useProjectAction } from './projectQueries.js';
import { canActAs, ROLE_HELP, ROLES } from './roles.js';

function Members({ project, canManage, isOwner }) {
  const path = `/projects/${project.id}/members`;
  const addMember = useProjectAction(
    project.id,
    (input) => api.post(path, input),
    'Member added',
  );
  const removeMember = useProjectAction(
    project.id,
    (userId) => api.delete(`${path}/${userId}`),
    'Member removed',
  );
  const changeRole = useProjectAction(
    project.id,
    ({ id, role }) => api.patch(`${path}/${id}`, { role }),
    'Role changed',
  );
  const isBusy = removeMember.isPending || changeRole.isPending;
  const choices = isOwner ? ['admin', 'member', 'viewer'] : ['member', 'viewer'];
  const canChange = ({ role }) => canManage && choices.includes(role);

  const add = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    addMember.mutate(Object.fromEntries(new FormData(form)), { onSuccess: () => form.reset() });
  };

  return (
    <section className={`${cardClass} p-5 sm:p-6`}>
      <h2 className="text-lg font-semibold">Members</h2>
      <ul className="mt-4 divide-y divide-line">
        {project.members.map((member) => (
          <li
            key={member.id}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 py-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={member.name} />
              <div className="min-w-0">
                <p className="font-medium wrap-anywhere">{member.name}</p>
                <p className="truncate text-sm text-muted">{member.email}</p>
              </div>
            </div>
            {canChange(member) ? (
              <div className="flex items-center gap-3">
                <select
                  aria-label={`Role of ${member.name}`}
                  className={`${inputClass} w-28`}
                  value={member.role}
                  disabled={isBusy}
                  onChange={(event) => changeRole.mutate({ id: member.id, role: event.target.value })}
                >
                  {choices.map((role) => (
                    <option key={role} value={role}>
                      {ROLES[role]}
                    </option>
                  ))}
                </select>
                <ConfirmButton
                  aria-label={`Remove ${member.name}`}
                  disabled={isBusy}
                  title={`Remove ${member.name}?`}
                  message="They will lose access to this project, and their open issues will be unassigned."
                  confirmLabel="Remove member"
                  onConfirm={() => removeMember.mutate(member.id)}
                >
                  Remove
                </ConfirmButton>
              </div>
            ) : (
              <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium">
                {ROLES[member.role]}
              </span>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <ErrorMessage error={removeMember.error ?? changeRole.error} />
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
          <Field label="Role" name="role" as="select" defaultValue="member">
            {choices.map((role) => (
              <option key={role} value={role}>
                {ROLES[role]}
              </option>
            ))}
          </Field>
          <ErrorMessage error={addMember.error} />
          <Button type="submit" variant="secondary" disabled={addMember.isPending}>
            Add member
          </Button>
        </form>
      )}
    </section>
  );
}

function RoleGuide() {
  return (
    <section className={`${cardClass} p-5 sm:p-6`}>
      <h2 className="text-lg font-semibold">What each role can do</h2>
      <dl className="mt-4 space-y-4 text-sm">
        {Object.entries(ROLES).map(([role, name]) => (
          <div key={role} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3">
            <dt className="font-medium">{name}</dt>
            <dd className="text-muted">{ROLE_HELP[role]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Details({ project, isOwner }) {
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
      {isOwner && (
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
      )}
    </section>
  );
}

export function ProjectSettingsPage() {
  const { project } = useOutletContext();
  const canManage = canActAs(project, 'admin');
  const isOwner = canActAs(project, 'owner');
  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <Members project={project} canManage={canManage} isOwner={isOwner} />
      <div className="space-y-6">
        {canManage && <Details project={project} isOwner={isOwner} />}
        <RoleGuide />
      </div>
    </div>
  );
}
