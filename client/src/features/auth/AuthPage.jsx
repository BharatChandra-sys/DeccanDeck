import { Link, Navigate, useLocation, useSearchParams } from 'react-router';
import { PasswordField } from '../../components/PasswordField.jsx';
import { ThemeSwitch } from '../../components/ThemeSwitch.jsx';
import { Brand } from '../../components/Sidebar.jsx';
import { Button, ErrorMessage, Field, fieldError } from '../../components/ui.jsx';
import { StatusBadge, STATUSES } from '../issues/issueLabels.jsx';
import { useTitle } from '../../services/useTitle.js';
import { GithubProblem } from '../github/GithubProblem.jsx';
import { useGoToGithub } from '../github/githubQueries.js';
import { useAbout, useMe, useSignIn } from './authQueries.js';

const MODES = {
  login: {
    title: 'Log in to DeccanDeck',
    action: 'Log in',
    other: { text: 'New here?', link: 'Create an account', to: '/register' },
  },
  register: {
    title: 'Create your account',
    action: 'Create account',
    other: { text: 'Already registered?', link: 'Log in', to: '/login' },
  },
};

export const STEPS = {
  REPORTED: 'Someone finds a bug and writes it down.',
  TRIAGED: 'The team agrees it is real and how urgent it is.',
  IN_PROGRESS: 'One person owns the fix.',
  RESOLVED: 'The fix is in, with a note on what it was.',
  CLOSED: 'The reporter checks it and closes it.',
};

function Intro() {
  return (
    <aside className="hidden flex-col justify-center border-r border-line bg-surface px-12 lg:flex xl:px-20">
      <h2 className="max-w-md text-page">Every bug has an owner and a history</h2>
      <ol className="mt-6 max-w-md space-y-5">
        {Object.keys(STATUSES).map((status) => (
          <li key={status} className="grid grid-cols-[7rem_minmax(0,1fr)] items-start gap-4">
            <span>
              <StatusBadge status={status} />
            </span>
            <span className="pt-0.5 text-small text-muted">{STEPS[status]}</span>
          </li>
        ))}
      </ol>
    </aside>
  );
}

function GithubSignIn() {
  const about = useAbout();
  const start = useGoToGithub('start');
  if (!about.data?.hasGithubSignIn) return null;
  return (
    <div className="mt-6 space-y-4">
      <div className="flex items-center gap-4 text-small text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <div className="grid">
        <Button variant="secondary" disabled={start.isPending} onClick={() => start.mutate()}>
          Continue with GitHub
        </Button>
      </div>
      <ErrorMessage error={start.error} />
    </div>
  );
}

export function AuthPage({ mode }) {
  const { title, action, other } = MODES[mode];
  useTitle(action);
  const isRegistering = mode === 'register';
  const location = useLocation();
  const [params] = useSearchParams();
  const { data: me } = useMe();
  const signIn = useSignIn(mode);

  if (me) return <Navigate to={location.state?.from ?? '/home'} replace />;

  const submit = (event) => {
    event.preventDefault();
    signIn.mutate(Object.fromEntries(new FormData(event.currentTarget)));
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <Intro />
      <main className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-12 sm:px-6">
        <div className="mb-10 flex items-center justify-between gap-4">
          <Brand to="/" />
          <div className="w-32">
            <ThemeSwitch />
          </div>
        </div>
        <h1 className="text-page">{title}</h1>
        <p className="mt-2 text-small text-muted">Track software issues from first report to fix.</p>
        {params.has('problem') && (
          <div className="mt-6">
            <GithubProblem code={params.get('problem')} />
          </div>
        )}
        <form onSubmit={submit} className="mt-8 space-y-5">
          {isRegistering && (
            <Field
              label="Name"
              name="name"
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
              error={fieldError(signIn.error, 'name')}
            />
          )}
          <Field
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            error={fieldError(signIn.error, 'email')}
          />
          <PasswordField
            autoComplete={isRegistering ? 'new-password' : 'current-password'}
            required
            minLength={isRegistering ? 8 : undefined}
            hint={isRegistering ? 'At least 8 characters, with a letter and a number.' : undefined}
            error={fieldError(signIn.error, 'password')}
          />
          <ErrorMessage error={signIn.error} />
          <div className="grid">
            <Button type="submit" disabled={signIn.isPending}>
              {action}
            </Button>
          </div>
        </form>
        <GithubSignIn />
        <p className="mt-6 text-caption text-muted">
          By creating an account, also with GitHub, you agree to the{' '}
          <Link to="/terms" className="underline">
            terms and conditions
          </Link>
          . The{' '}
          <Link to="/privacy" className="underline">
            privacy policy
          </Link>{' '}
          explains what is stored.
        </p>
        <p className="mt-8 text-small text-muted">
          {other.text}{' '}
          <Link to={other.to} state={location.state}
            className="inline-flex min-h-6 items-center font-medium text-accent underline"
         >
            {other.link}
          </Link>
        </p>
      </main>
    </div>
  );
}
