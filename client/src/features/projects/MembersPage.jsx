import { useMutation, useQueryClient } from '@tanstack/react-query';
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
  Tag,
} from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { useOrganisation } from '../organisations/organisationQueries.js';
import { useProjectAction } from './projectQueries.js';
import { canActAs, ROLE_HELP, ROLES } from './roles.js';

const roleOptions = (roles) =>
  roles.map((role) => (
    <option key={role} value={role}>
      {ROLES[role]}
    </option>
  ));

function PersonField({ project, error }) {
  const organisation = useOrganisation(project.organisationId);
  const isMember = new Set(project.members.map(({ id }) => id));
  const people = (organisation.data?.people ?? []).filter(({ id }) => !isMember.has(id));
  if (people.length > 0) {
    return (
      <Field
        label="Person"
        name="email"
        as="select"
        required
        hint="Someone missing? Invite them to the organisation first."
        error={error}
      >
        {people.map(({ id, name, title, email }) => (
          <option key={id} value={email}>
            {title ? `${name}, ${title}` : name}
          </option>
        ))}
      </Field>
    );
  }
  return (
    <Field
      label="Email"
      name="email"
      type="email"
      required
      hint={
        project.organisationId
          ? 'They have to be in the organisation first.'
          : 'They need a DeccanDeck account first.'
      }
      error={error}
    />
  );
}

function AddMember({ project, choices }) {
  const addMember = useProjectAction(
    project.id,
    (input) => api.post(`/projects/${project.id}/members`, input),
    'Member added',
  );
  const add = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    addMember.mutate(Object.fromEntries(new FormData(form)), { onSuccess: () => form.reset() });
  };
  return (
    <section className={`${cardClass} p-5 sm:p-6`}>
      <h3 className="text-card">Add someone</h3>
      <form onSubmit={add} className="mt-4 space-y-5">
        <PersonField project={project} error={fieldError(addMember.error, 'email')} />
        <Field label="Role" name="role" as="select" defaultValue="member">
          {roleOptions(choices)}
        </Field>
        <ErrorMessage error={addMember.error} />
        <Button type="submit" disabled={addMember.isPending}>
          Add member
        </Button>
      </form>
    </section>
  );
}

function LeaveProject({ project }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const leave = useMutation({
    mutationFn: () => api.post(`/projects/${project.id}/leave`),
    meta: { success: 'You left the project' },
    onSuccess: () => {
      navigate('/projects');
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['my'] });
    },
  });
  return (
    <section className={`${cardClass} space-y-4 p-5 sm:p-6`}>
      <h3 className="text-card">Leave this project</h3>
      <p className="text-small text-muted">
        You lose access, and your open issues are unassigned. To come back, someone has to add you
        again.
      </p>
      <ErrorMessage error={leave.error} />
      <ConfirmButton
        disabled={leave.isPending}
        title={`Leave ${project.name}?`}
        message="You will lose access, and your open issues will be unassigned."
        confirmLabel="Yes, leave"
        onConfirm={() => leave.mutate()}
      >
        Leave project
      </ConfirmButton>
    </section>
  );
}

function MemberList({ project, me, canManage, choices }) {
  const path = `/projects/${project.id}/members`;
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

  return (
    <section className={`${cardClass} px-5 py-2 sm:px-6`}>
      <ul className="divide-y divide-line">
        {project.members.map((member) => {
          const isMe = member.id === me.id;
          const canChange = canManage && !isMe && choices.includes(member.role);
          return (
            <li
              key={member.id}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 py-3 text-small"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={member.name} />
                <div className="min-w-0">
                  <p className="font-medium wrap-anywhere">
                    {member.name}
                    {isMe && <span className="font-normal text-muted"> (you)</span>}
                  </p>
                  <p className="truncate text-muted">{member.email}</p>
                </div>
              </div>
              {canChange ? (
                <div className="flex items-center gap-3">
                  <select
                    aria-label={`Role of ${member.name}`}
                    className={`${inputClass} w-28`}
                    value={member.role}
                    disabled={isBusy}
                    onChange={(event) =>
                      changeRole.mutate({ id: member.id, role: event.target.value })
                    }
                  >
                    {roleOptions(choices)}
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
                <Tag>{ROLES[member.role]}</Tag>
              )}
            </li>
          );
        })}
      </ul>
      <ErrorMessage error={removeMember.error ?? changeRole.error} />
    </section>
  );
}

export function MembersPage() {
  const { me, project } = useOutletContext();
  const canManage = canActAs(project, 'admin');
  const choices = canActAs(project, 'owner')
    ? ['admin', 'member', 'viewer']
    : ['member', 'viewer'];
  return (
    <div className="space-y-4">
      <h2 className="text-section">
        Members <span className="font-normal text-muted">({project.members.length})</span>
      </h2>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <MemberList project={project} me={me} canManage={canManage} choices={choices} />
        <div className="space-y-6">
          {canManage && <AddMember project={project} choices={choices} />}
          <section className={`${cardClass} p-5 sm:p-6`}>
            <h3 className="text-card">What each role can do</h3>
            <dl className="mt-4 space-y-4 text-small">
              {Object.entries(ROLES).map(([role, name]) => (
                <div key={role} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3">
                  <dt className="font-medium">{name}</dt>
                  <dd className="text-muted">{ROLE_HELP[role]}</dd>
                </div>
              ))}
            </dl>
          </section>
          {project.role !== 'owner' && <LeaveProject project={project} />}
        </div>
      </div>
    </div>
  );
}
