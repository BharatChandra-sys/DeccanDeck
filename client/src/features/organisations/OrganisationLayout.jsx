import { Outlet, useOutletContext, useParams } from 'react-router';
import { TabLinks } from '../../components/TabLinks.jsx';
import { QueryState } from '../../components/ui.jsx';
import { useTitle } from '../../services/useTitle.js';
import { useOrganisation } from './organisationQueries.js';
import { canManagePeople } from './organisationRoles.js';

function linksFor(organisation) {
  const path = `/organisations/${organisation.id}`;
  return [
    { to: path, label: 'Projects', end: true },
    ...(organisation.role === 'guest' ? [] : [{ to: `${path}/people`, label: 'People' }]),
    ...(canManagePeople(organisation)
      ? [
          { to: `${path}/invites`, label: 'Invites' },
          { to: `${path}/history`, label: 'History' },
        ]
      : []),
    { to: `${path}/settings`, label: 'Settings' },
  ];
}

export function OrganisationLayout() {
  const { organisationId } = useParams();
  const { me } = useOutletContext();
  const organisation = useOrganisation(organisationId);
  useTitle(organisation.data?.name ?? 'Organisation');
  return (
    <QueryState query={organisation}>
      {(data) => (
        <div>
          <h1 className="text-page wrap-anywhere">{data.name}</h1>
          <TabLinks label="Organisation" links={linksFor(data)} className="mt-3 mb-6" />
          <Outlet key={data.id} context={{ me, organisation: data }} />
        </div>
      )}
    </QueryState>
  );
}
