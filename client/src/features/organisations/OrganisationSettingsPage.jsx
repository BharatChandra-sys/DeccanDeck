import { useNavigate, useOutletContext } from 'react-router';
import {
  Button,
  cardClass,
  ConfirmButton,
  ErrorMessage,
  Field,
  fieldError,
} from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { useOrganisationAction } from './organisationQueries.js';
import { canManagePeople } from './organisationRoles.js';

function Rename({ organisation }) {
  const rename = useOrganisationAction(
    (input) => api.patch(`/organisations/${organisation.id}`, input),
    'Organisation saved',
  );
  const save = (event) => {
    event.preventDefault();
    rename.mutate(Object.fromEntries(new FormData(event.currentTarget)));
  };
  return (
    <form onSubmit={save} className={`${cardClass} space-y-5 p-5 sm:p-6`}>
      <h2 className="text-section">Details</h2>
      <Field
        label="Company or team name"
        name="name"
        defaultValue={organisation.name}
        required
        minLength={2}
        maxLength={100}
        error={fieldError(rename.error, 'name')}
      />
      <ErrorMessage error={rename.error} />
      <Button type="submit" disabled={rename.isPending}>
        Save
      </Button>
    </form>
  );
}

function Leave({ organisation }) {
  const navigate = useNavigate();
  const leave = useOrganisationAction(
    () => api.post(`/organisations/${organisation.id}/leave`),
    'You left the organisation',
  );
  return (
    <section className={`${cardClass} space-y-4 p-5 sm:p-6`}>
      <h2 className="text-section">Leave this organisation</h2>
      {organisation.role === 'owner' ? (
        <p className="text-small text-muted">
          You are the owner. To leave, first make someone else the owner on the People page.
        </p>
      ) : (
        <>
          <p className="text-small text-muted">
            You lose access to all of its projects. The owner takes over projects you own, and you
            need a new invite to come back.
          </p>
          <ErrorMessage error={leave.error} />
          <ConfirmButton
            disabled={leave.isPending}
            title={`Leave ${organisation.name}?`}
            message="You will lose access to all of its projects."
            confirmLabel="Yes, leave"
            onConfirm={() => {
              navigate('/organisations');
              leave.mutate();
            }}
          >
            Leave organisation
          </ConfirmButton>
        </>
      )}
    </section>
  );
}

export function OrganisationSettingsPage() {
  const { organisation } = useOutletContext();
  return (
    <div className="max-w-3xl space-y-6">
      {canManagePeople(organisation) && (
        <Rename key={organisation.name} organisation={organisation} />
      )}
      <Leave organisation={organisation} />
    </div>
  );
}
