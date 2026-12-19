import { useState } from 'react';
import { useOutletContext } from 'react-router';
import {
  Button,
  cardClass,
  ConfirmButton,
  ErrorMessage,
  Field,
  fieldError,
  QueryState,
} from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { formatDate } from '../../services/format.js';
import { useInvites, useOrganisationAction } from './organisationQueries.js';
import { givableRoles, ORGANISATION_ROLES } from './organisationRoles.js';

// The part after # stays in the browser, so the token never reaches a server log.
const linkFor = (token) => `${window.location.origin}/join#${token}`;

function NewLink({ token }) {
  const [isCopied, setIsCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(linkFor(token));
    setIsCopied(true);
  };
  return (
    <div className="mt-5 space-y-4 border-t border-line pt-5">
      <Field
        label="Invite link"
        value={linkFor(token)}
        readOnly
        onFocus={(event) => event.target.select()}
        hint="Send it to one person. It works once, for 7 days, and is not shown again."
      />
      <Button variant="secondary" onClick={copy}>
        {isCopied ? 'Copied' : 'Copy link'}
      </Button>
    </div>
  );
}

function CreateInvite({ organisation }) {
  const create = useOrganisationAction(
    (input) => api.post(`/organisations/${organisation.id}/invites`, input),
    'Invite link created',
  );
  const submit = (event) => {
    event.preventDefault();
    create.mutate(Object.fromEntries(new FormData(event.currentTarget)));
  };
  return (
    <section className={`${cardClass} p-5 sm:p-6`}>
      <h2 className="text-card">Invite someone</h2>
      <form onSubmit={submit} className="mt-4 space-y-5">
        <Field label="Role" name="role" as="select" defaultValue="employee">
          {givableRoles(organisation).map((role) => (
            <option key={role} value={role}>
              {ORGANISATION_ROLES[role]}
            </option>
          ))}
        </Field>
        <Field
          label="Job title (optional)"
          name="title"
          maxLength={60}
          placeholder="Tester"
          error={fieldError(create.error, 'title')}
        />
        <ErrorMessage error={create.error} />
        <Button type="submit" disabled={create.isPending}>
          Create invite link
        </Button>
      </form>
      {create.data && <NewLink key={create.data.token} token={create.data.token} />}
    </section>
  );
}

function OpenInvites({ organisation }) {
  const invites = useInvites(organisation.id);
  const cancel = useOrganisationAction(
    (id) => api.delete(`/organisations/${organisation.id}/invites/${id}`),
    'Invite cancelled',
  );
  return (
    <section className={`${cardClass} p-5 sm:p-6`}>
      <h2 className="text-card">Waiting to be used</h2>
      <QueryState query={invites}>
        {(items) =>
          items.length === 0 ? (
            <p className="mt-2 text-small text-muted">No open invites.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {items.map(({ id, role, title, createdBy, expiresAt }) => (
                <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-small">
                  <div>
                    <p className="font-medium">
                      {ORGANISATION_ROLES[role]}
                      {title && `, ${title}`}
                    </p>
                    <p className="text-muted">
                      Created by {createdBy ?? 'a deleted user'}. Ends {formatDate(expiresAt)}
                    </p>
                  </div>
                  {givableRoles(organisation).includes(role) && (
                    <ConfirmButton
                      disabled={cancel.isPending}
                      title="Cancel this invite?"
                      message="The link stops working straight away."
                      confirmLabel="Yes, cancel it"
                      onConfirm={() => cancel.mutate(id)}
                    >
                      Cancel invite
                    </ConfirmButton>
                  )}
                </li>
              ))}
            </ul>
          )
        }
      </QueryState>
      <ErrorMessage error={cancel.error} />
    </section>
  );
}

export function InvitesPage() {
  const { organisation } = useOutletContext();
  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <CreateInvite organisation={organisation} />
      <OpenInvites organisation={organisation} />
    </div>
  );
}
