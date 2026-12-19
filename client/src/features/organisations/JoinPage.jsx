import { Link, useLocation, useNavigate } from 'react-router';
import { Brand } from '../../components/Sidebar.jsx';
import {
  Button,
  buttonClass,
  cardClass,
  ErrorMessage,
  QueryState,
} from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { useTitle } from '../../services/useTitle.js';
import { useMe } from '../auth/authQueries.js';
import { useInvite, useOrganisationAction } from './organisationQueries.js';
import { ORGANISATION_ROLES } from './organisationRoles.js';

const WHAT_YOU_CAN_DO = {
  admin: 'You can invite and remove people, and manage every project in the organisation.',
  employee: 'You can create projects, and work in the projects you are added to.',
  guest: 'You can see only the projects you are added to.',
};

function Accept({ token, invite, me }) {
  const navigate = useNavigate();
  const accept = useOrganisationAction(() => api.post('/invites/accept', { token }), 'You have joined');
  const join = () =>
    accept.mutate(undefined, {
      onSuccess: ({ organisation }) => navigate(`/organisations/${organisation.id}`, { replace: true }),
    });
  return (
    <>
      <p className="text-small text-muted">
        You are logged in as <span className="font-medium text-ink">{me.email}</span>.
      </p>
      <ErrorMessage error={accept.error} />
      <Button disabled={accept.isPending} onClick={join}>
        Join {invite.organisation}
      </Button>
    </>
  );
}

function SignInFirst() {
  const { pathname, hash } = useLocation();
  const state = { from: pathname + hash };
  return (
    <>
      <p className="text-small text-muted">First create an account, or log in if you have one.</p>
      <div className="flex flex-wrap gap-3">
        <Link to="/register" state={state} className={buttonClass()}>
          Create an account
        </Link>
        <Link to="/login" state={state} className={buttonClass('secondary')}>
          Log in
        </Link>
      </div>
    </>
  );
}

export function JoinPage() {
  useTitle('Join an organisation');
  const token = useLocation().hash.slice(1);
  const invite = useInvite(token);
  const me = useMe();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="mb-8">
        <Brand to="/" />
      </div>
      <div className={`${cardClass} space-y-5 p-5 sm:p-6`}>
        {token ? (
          <QueryState query={invite}>
            {(data) => (
              <>
                <h1 className="text-page wrap-anywhere">Join {data.organisation}</h1>
                <p className="text-small">
                  You are invited as <strong>{ORGANISATION_ROLES[data.role].toLowerCase()}</strong>
                  {data.title && `, ${data.title}`}. {WHAT_YOU_CAN_DO[data.role]}
                </p>
                <QueryState query={me}>
                  {(user) =>
                    user ? <Accept token={token} invite={data} me={user} /> : <SignInFirst />
                  }
                </QueryState>
              </>
            )}
          </QueryState>
        ) : (
          <>
            <h1 className="text-page">This link is not complete</h1>
            <p className="text-small text-muted">
              Copy the whole invite link and open it again, or ask for a new one.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
