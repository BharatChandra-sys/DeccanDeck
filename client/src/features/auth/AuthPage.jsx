import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { ThemeSwitch } from '../../components/ThemeSwitch.jsx';
import { Brand } from '../../components/Sidebar.jsx';
import { Button, ErrorMessage, Field, fieldError } from '../../components/ui.jsx';
import { StatusBadge, STATUSES } from '../issues/issueLabels.jsx';
import { useMe, useSignIn } from './authQueries.js';

const MODES = {
  login: {
    title: 'Log in to DeccanDesk',
    action: 'Log in',
    other: { text: 'New here?', link: 'Create an account', to: '/register' },
  },
  register: {
    title: 'Create your account',
    action: 'Create account',
    other: { text: 'Already registered?', link: 'Log in', to: '/login' },
  },
};

function PasswordField(props) {
  const [isVisible, setIsVisible] = useState(false);
  return (
    <Field
      label="Password"
      name="password"
      type={isVisible ? 'text' : 'password'}
      autoCapitalize="none"
      spellCheck={false}
      suffix={
        <button
          type="button"
          aria-label={isVisible ? 'Hide password' : 'Show password'}
          onClick={() => setIsVisible(!isVisible)}
          className="absolute inset-y-0 right-0 px-3 text-sm font-medium text-muted hover:text-ink"
        >
          {isVisible ? 'Hide' : 'Show'}
        </button>
      }
      {...props}
    />
  );
}

const STEPS = {
  REPORTED: 'Someone finds a bug and writes it down.',
  TRIAGED: 'The team agrees it is real and how urgent it is.',
  IN_PROGRESS: 'One person owns the fix.',
  RESOLVED: 'The fix is in, with a note on what it was.',
  CLOSED: 'The reporter checks it and closes it.',
};

function Intro() {
  return (
    <aside className="hidden flex-col justify-center border-r border-line bg-surface px-12 lg:flex xl:px-20">
      <h2 className="max-w-md text-3xl font-semibold tracking-tight">
        Every bug has an owner and a history
      </h2>
      <ol className="mt-10 max-w-md space-y-5">
        {Object.keys(STATUSES).map((status) => (
          <li key={status} className="grid grid-cols-[7rem_minmax(0,1fr)] items-start gap-4">
            <span>
              <StatusBadge status={status} />
            </span>
            <span className="pt-0.5 text-sm text-muted">{STEPS[status]}</span>
          </li>
        ))}
      </ol>
    </aside>
  );
}

export function AuthPage({ mode }) {
  const { title, action, other } = MODES[mode];
  const isRegistering = mode === 'register';
  const location = useLocation();
  const { data: me } = useMe();
  const signIn = useSignIn(mode);

  if (me) return <Navigate to={location.state?.from ?? '/'} replace />;

  const submit = (event) => {
    event.preventDefault();
    signIn.mutate(Object.fromEntries(new FormData(event.currentTarget)));
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <Intro />
      <main className="mx-auto flex w-full max-w-sm flex-col justify-center px-5 py-12">
        <div className="mb-10 flex items-center justify-between gap-4">
          <Brand />
          <div className="w-32">
            <ThemeSwitch />
          </div>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-muted">Track software issues from first report to fix.</p>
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
          <Button type="submit" disabled={signIn.isPending}>
            {action}
          </Button>
        </form>
        <p className="mt-8 text-sm text-muted">
          {other.text}{' '}
          <Link to={other.to} state={location.state} className="font-medium text-accent underline">
            {other.link}
          </Link>
        </p>
      </main>
    </div>
  );
}
