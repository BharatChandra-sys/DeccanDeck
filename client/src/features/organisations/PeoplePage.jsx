import { useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import {
  Avatar,
  Button,
  buttonClass,
  cardClass,
  ConfirmButton,
  ErrorMessage,
  Field,
  fieldError,
  Modal,
  Tag,
} from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { useOrganisationAction } from './organisationQueries.js';
import {
  canManagePeople,
  givableRoles,
  ORGANISATION_ROLE_HELP,
  ORGANISATION_ROLES,
} from './organisationRoles.js';

function EditPerson({ organisation, person, isMe, onDone }) {
  const change = useOrganisationAction(
    (input) => api.patch(`/organisations/${organisation.id}/people/${person.id}`, input),
    'Person saved',
  );
  const roles = [...(organisation.role === 'owner' ? ['owner'] : []), ...givableRoles(organisation)];
  const save = (event) => {
    event.preventDefault();
    const input = Object.fromEntries(new FormData(event.currentTarget));
    change.mutate(input, { onSuccess: onDone });
  };
  return (
    <Modal title={person.name} onClose={onDone}>
      <form onSubmit={save} className="space-y-5">
        {!isMe && (
          <Field
            label="Role"
            name="role"
            as="select"
            defaultValue={person.role}
            hint={roles.includes('owner') ? 'If you make them the owner, you become an admin.' : undefined}
          >
            {roles.map((role) => (
              <option key={role} value={role}>
                {ORGANISATION_ROLES[role]}
              </option>
            ))}
          </Field>
        )}
        <Field
          label="Job title (optional)"
          name="title"
          defaultValue={person.title}
          maxLength={60}
          hint="Such as Tester or Team lead. It doesn't change what they can do."
          error={fieldError(change.error, 'title')}
        />
        <ErrorMessage error={change.error} />
        <div className="flex gap-3">
          <Button type="submit" disabled={change.isPending}>
            Save
          </Button>
          <Button variant="secondary" onClick={onDone}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function Person({ organisation, person, me }) {
  const [isEditing, setIsEditing] = useState(false);
  const remove = useOrganisationAction(
    () => api.delete(`/organisations/${organisation.id}/people/${person.id}`),
    'Person removed',
  );
  const isMe = person.id === me.id;
  const canChange =
    canManagePeople(organisation) && (isMe || givableRoles(organisation).includes(person.role));
  return (
    <li className="py-4 text-small">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={person.name} />
          <div className="min-w-0">
            <p className="font-medium wrap-anywhere">
              {person.name}
              {isMe && <span className="font-normal text-muted"> (you)</span>}
            </p>
            <p className="text-muted wrap-anywhere">
              {person.title && `${person.title}, `}
              {person.email}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Tag>{ORGANISATION_ROLES[person.role]}</Tag>
          {canChange && (
            <Button
              variant="secondary"
              aria-label={`Edit ${person.name}`}
              onClick={() => setIsEditing(true)}
            >
              Edit
            </Button>
          )}
          {canChange && !isMe && (
            <ConfirmButton
              aria-label={`Remove ${person.name}`}
              disabled={remove.isPending}
              title={`Remove ${person.name}?`}
              message="They lose access to every project in this organisation. Their open issues are unassigned, and the organisation's owner takes over projects they own."
              confirmLabel="Yes, remove"
              onConfirm={() => remove.mutate()}
            >
              Remove
            </ConfirmButton>
          )}
        </div>
      </div>
      <ErrorMessage error={remove.error} />
      {isEditing && (
        <EditPerson
          organisation={organisation}
          person={person}
          isMe={isMe}
          onDone={() => setIsEditing(false)}
        />
      )}
    </li>
  );
}

export function PeoplePage() {
  const { me, organisation } = useOutletContext();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-section">
          People <span className="font-normal text-muted">({organisation.people.length})</span>
        </h2>
        {canManagePeople(organisation) && (
          <Link to={`/organisations/${organisation.id}/invites`} className={buttonClass()}>
            Invite someone
          </Link>
        )}
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className={`${cardClass} px-5 py-1 sm:px-6`}>
          <ul className="divide-y divide-line">
            {organisation.people.map((person) => (
              <Person key={person.id} organisation={organisation} person={person} me={me} />
            ))}
          </ul>
        </section>
        <section className={`${cardClass} p-5 sm:p-6`}>
          <h3 className="text-card">What each role can do</h3>
          <dl className="mt-4 space-y-4 text-small">
            {Object.entries(ORGANISATION_ROLES).map(([role, name]) => (
              <div key={role} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3">
                <dt className="font-medium">{name}</dt>
                <dd className="text-muted">{ORGANISATION_ROLE_HELP[role]}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 border-t border-line pt-4 text-small text-muted">
            Inside a project, each person also has a project role. The same employee can lead one
            project and only view another.
          </p>
        </section>
      </div>
    </div>
  );
}
