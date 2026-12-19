import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useOutletContext, useSearchParams } from 'react-router';
import { Icon } from '../../components/Icon.jsx';
import {
  Button,
  buttonClass,
  cardClass,
  ConfirmButton,
  ErrorMessage,
  QueryState,
  Tag,
  TimeAgo,
} from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { GithubProblem } from '../github/GithubProblem.jsx';
import { useGithubConnection, useGoToGithub } from '../github/githubQueries.js';

const RESULTS = {
  connected: 'Your GitHub account is connected and the list below is up to date.',
  installed: 'GitHub saved your choice. Press “Refresh list” to load your repositories here.',
};

function NotConnected() {
  const connect = useGoToGithub('connect');
  return (
    <>
      <p className="text-small text-muted">
        Connect your GitHub account to import issues from your private repositories. DeccanDeck can
        only read. It never changes anything on GitHub.
      </p>
      <ErrorMessage error={connect.error} />
      <Button disabled={connect.isPending} onClick={() => connect.mutate()}>
        Connect GitHub
      </Button>
    </>
  );
}

function useDisconnect() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete('/auth/github'),
    meta: { success: 'GitHub disconnected' },
    onSuccess: ({ user }) => {
      queryClient.setQueryData(['me'], user);
      return queryClient.invalidateQueries({ queryKey: ['github-connection'] });
    },
  });
}

function Connected({ connection }) {
  const refresh = useGoToGithub('connect');
  const disconnect = useDisconnect();
  const { login, checkedAt, repos, installUrl } = connection;
  return (
    <>
      <p className="text-small">
        Connected as <span className="font-medium wrap-anywhere">{login}</span>.{' '}
        <span className="text-muted">DeccanDeck can only read your repositories.</span>
      </p>
      <div>
        <h3 className="text-card">Repositories DeccanDeck can read</h3>
        {checkedAt && (
          <p className="text-small text-muted">
            List loaded <TimeAgo value={checkedAt} />
          </p>
        )}
        {repos.length === 0 ? (
          <p className="mt-3 text-small text-muted">
            None yet. Choose repositories on GitHub, then come back and refresh the list.
          </p>
        ) : (
          <ul className="mt-3 max-h-80 divide-y divide-line overflow-y-auto rounded-md border border-line">
            {repos.map((repo) => (
              <li key={repo.name} className="flex items-center gap-3 px-4 py-2.5 text-small">
                <span className="min-w-0 flex-1 font-medium wrap-anywhere">{repo.name}</span>
                {repo.isPrivate && <Tag>Private</Tag>}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-wrap gap-3">
        <a href={installUrl} className={buttonClass('secondary')}>
          Choose repositories
          <Icon name="external" className="size-4" />
        </a>
        <Button variant="secondary" disabled={refresh.isPending} onClick={() => refresh.mutate()}>
          Refresh list
        </Button>
      </div>
      <ErrorMessage error={refresh.error} />
      <div className="space-y-3 border-t border-line pt-5">
        <p className="text-small text-muted">
          Disconnecting stops updates from private repositories you imported from. The issues stay.
        </p>
        <ErrorMessage error={disconnect.error} />
        {disconnect.error?.code === 'PASSWORD_NEEDED' && (
          <Link
            to="/account/password"
            className="inline-flex min-h-6 items-center text-small font-medium text-accent underline"
          >
            Set a password
          </Link>
        )}
        <div>
          <ConfirmButton
            disabled={disconnect.isPending}
            title="Disconnect GitHub?"
            message="You will no longer be able to log in with GitHub. You can connect it again at any time."
            confirmLabel="Yes, disconnect"
            onConfirm={() => disconnect.mutate()}
          >
            Disconnect
          </ConfirmButton>
        </div>
      </div>
    </>
  );
}

export function GithubAccountPage() {
  const { me } = useOutletContext();
  const [params] = useSearchParams();
  const connection = useGithubConnection();
  const result = RESULTS[params.get('result')];
  return (
    <section className={`${cardClass} space-y-5 p-5 sm:p-6`}>
      <h2 className="text-section">GitHub</h2>
      <GithubProblem code={params.get('problem')} />
      {result && me.githubLogin && (
        <p role="status" className="rounded-md bg-raised px-4 py-3 text-small">
          {result}
        </p>
      )}
      <QueryState query={connection}>
        {(data) => {
          if (!data.isAvailable) {
            return (
              <p className="text-small text-muted">
                Connecting a GitHub account is not set up on this server. You can still import
                issues from public repositories on a project’s GitHub page.
              </p>
            );
          }
          return data.login ? <Connected connection={data} /> : <NotConnected />;
        }}
      </QueryState>
    </section>
  );
}
