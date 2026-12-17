import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { Button, ErrorMessage, Field, fieldError } from '../../components/ui.jsx';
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
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5 py-12">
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
  );
}
