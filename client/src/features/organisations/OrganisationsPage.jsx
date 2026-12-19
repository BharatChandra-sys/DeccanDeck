import { Link, useNavigate } from 'react-router';
import {
  Button,
  cardClass,
  ErrorMessage,
  Field,
  fieldError,
  QueryState,
  Tag,
} from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { useTitle } from '../../services/useTitle.js';
import { useOrganisationAction, useOrganisations } from './organisationQueries.js';
import { ORGANISATION_ROLES } from './organisationRoles.js';

function NewOrganisation() {
  const navigate = useNavigate();
  const create = useOrganisationAction(
    (input) => api.post('/organisations', input),
    'Organisation created',
  );
  const submit = (event) => {
    event.preventDefault();
    create.mutate(Object.fromEntries(new FormData(event.currentTarget)), {
      onSuccess: ({ organisation }) => navigate(`/organisations/${organisation.id}/people`),
    });
  };
  return (
    <section className={`${cardClass} p-5 sm:p-6`}>
      <h2 className="text-card">Create an organisation</h2>
      <p className="mt-1 text-small text-muted">
        You will be its owner. You can then invite people and create projects in it.
      </p>
      <form onSubmit={submit} className="mt-4 space-y-5">
        <Field
          label="Company or team name"
          name="name"
          required
          minLength={2}
          maxLength={100}
          error={fieldError(create.error, 'name')}
        />
        <ErrorMessage error={create.error} />
        <Button type="submit" disabled={create.isPending}>
          Create organisation
        </Button>
      </form>
    </section>
  );
}

export function OrganisationsPage() {
  useTitle('Organisations');
  const organisations = useOrganisations();
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-page">Organisations</h1>
        <p className="mt-1 text-small text-muted">
          An organisation keeps the people and projects of one company together. To join one, open
          the invite link from its admin.
        </p>
      </div>
      <QueryState query={organisations}>
        {(items) =>
          items.length > 0 && (
            <ul className={`${cardClass} divide-y divide-line`}>
              {items.map(({ id, name, role }) => (
                <li key={id}>
                  <Link
                    to={`/organisations/${id}`}
                    className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-raised"
                  >
                    <span className="font-medium wrap-anywhere">{name}</span>
                    <Tag>{ORGANISATION_ROLES[role]}</Tag>
                  </Link>
                </li>
              ))}
            </ul>
          )
        }
      </QueryState>
      <NewOrganisation />
    </div>
  );
}
