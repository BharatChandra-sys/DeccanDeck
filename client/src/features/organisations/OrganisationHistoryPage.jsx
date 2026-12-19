import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { cardClass, Pagination, QueryState, TimeAgo } from '../../components/ui.jsx';
import { useOrganisationHistory } from './organisationQueries.js';
import { ORGANISATION_ROLES } from './organisationRoles.js';

const nameOf = (person) => person?.name ?? 'a deleted user';
const inProjects = ({ projects }) =>
  projects > 0 ? ` and from ${projects} ${projects === 1 ? 'project' : 'projects'}` : '';

const DESCRIBE = {
  ORGANISATION_CREATED: () => 'created the organisation',
  ORGANISATION_RENAMED: ({ from, to }) => `renamed it from "${from}" to "${to}"`,
  PERSON_JOINED: ({ role }) => `joined as ${ORGANISATION_ROLES[role].toLowerCase()}`,
  PERSON_LEFT: () => 'left the organisation',
  PERSON_REMOVED: (changes, person) => `removed ${nameOf(person)}${inProjects(changes)}`,
  PERSON_ROLE_CHANGED: ({ from, to }, person) =>
    `changed ${nameOf(person)} from ${ORGANISATION_ROLES[from].toLowerCase()} to ${ORGANISATION_ROLES[to].toLowerCase()}`,
  INVITE_CREATED: ({ role }) => `created an invite for a new ${ORGANISATION_ROLES[role].toLowerCase()}`,
  INVITE_CANCELLED: ({ role }) => `cancelled an invite for a new ${ORGANISATION_ROLES[role].toLowerCase()}`,
};

export function OrganisationHistoryPage() {
  const { organisation } = useOutletContext();
  const [page, setPage] = useState(1);
  const history = useOrganisationHistory(organisation.id, page);
  return (
    <div className="max-w-3xl space-y-4">
      <h2 className="text-section">History</h2>
      <QueryState query={history}>
        {({ history: items, pagination }) => (
          <>
            <ol className={`${cardClass} divide-y divide-line`}>
              {items.map(({ id, actor, person, action, changes, createdAt }) => (
                <li key={id} className="px-5 py-3 text-small">
                  <p className="wrap-anywhere">
                    <span className="font-medium">{actor?.name ?? 'Someone'}</span>{' '}
                    {DESCRIBE[action]?.(changes, person) ?? 'made a change'}
                  </p>
                  <span className="text-muted">
                    <TimeAgo value={createdAt} />
                  </span>
                </li>
              ))}
            </ol>
            <Pagination pagination={pagination} onChange={setPage} />
          </>
        )}
      </QueryState>
    </div>
  );
}
