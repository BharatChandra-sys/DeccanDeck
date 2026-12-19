import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { Outlet, useOutletContext } from 'react-router';
import { PasswordField } from '../../components/PasswordField.jsx';
import { TabLinks } from '../../components/TabLinks.jsx';
import { Button, cardClass, ErrorMessage, Field, fieldError } from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { formatDate } from '../../services/format.js';
import {
  ACCENTS,
  getAccent,
  getTheme,
  saveAccent,
  saveTheme,
  subscribe,
  THEMES,
} from '../../services/theme.js';
import { useTitle } from '../../services/useTitle.js';

const LINKS = [
  { to: '/account', label: 'Profile', end: true },
  { to: '/account/password', label: 'Password' },
  { to: '/account/github', label: 'GitHub' },
  { to: '/account/appearance', label: 'Appearance' },
];

const formClass = `${cardClass} space-y-5 p-5 sm:p-6`;

function useAccountAction(send, success) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    meta: { success },
    onSuccess: ({ user }) => queryClient.setQueryData(['me'], user),
  });
}

export function AccountLayout() {
  useTitle('Your account');
  return (
    <div className="max-w-3xl">
      <h1 className="text-page">Your account</h1>
      <TabLinks label="Account" links={LINKS} className="mt-3 mb-6" />
      <Outlet context={useOutletContext()} />
    </div>
  );
}

export function ProfilePage() {
  const { me } = useOutletContext();
  const queryClient = useQueryClient();
  const update = useAccountAction((input) => api.patch('/auth/me', input), 'Profile saved');
  const save = (event) => {
    event.preventDefault();
    // Your name is shown all over the app, so everything that may contain it is loaded again.
    update.mutate(Object.fromEntries(new FormData(event.currentTarget)), {
      onSuccess: () =>
        queryClient.invalidateQueries({ predicate: ({ queryKey }) => queryKey[0] !== 'me' }),
    });
  };
  return (
    <form onSubmit={save} className={formClass}>
      <h2 className="text-section">Profile</h2>
      <Field
        label="Name"
        name="name"
        autoComplete="name"
        defaultValue={me.name}
        required
        minLength={2}
        maxLength={80}
        hint="This is what your teammates see."
        error={fieldError(update.error, 'name')}
      />
      <Field
        label="Email"
        type="email"
        value={me.email}
        disabled
        readOnly
        hint="You log in with this, and teams use it to add you. It cannot be changed yet."
      />
      <p className="text-small text-muted">Member since {formatDate(me.createdAt)}</p>
      <ErrorMessage error={update.error} />
      <Button type="submit" disabled={update.isPending}>
        Save changes
      </Button>
    </form>
  );
}

export function PasswordPage() {
  const { me } = useOutletContext();
  const change = useAccountAction(
    (input) => api.post('/auth/password', input),
    me.hasPassword ? 'Password changed' : 'Password set',
  );
  const save = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const { currentPassword, newPassword } = Object.fromEntries(new FormData(form));
    change.mutate({ currentPassword, newPassword }, { onSuccess: () => form.reset() });
  };
  return (
    <form onSubmit={save} className={formClass}>
      <h2 className="text-section">
        {me.hasPassword ? 'Change your password' : 'Set a password'}
      </h2>
      {!me.hasPassword && (
        <p className="text-small text-muted">
          You log in with GitHub. Set a password to log in with your email as well.
        </p>
      )}
      <input type="email" name="username" autoComplete="username" value={me.email} readOnly hidden />
      {me.hasPassword && (
        <PasswordField
          label="Current password"
          name="currentPassword"
          autoComplete="current-password"
          required
          error={fieldError(change.error, 'currentPassword')}
        />
      )}
      <PasswordField
        label="New password"
        name="newPassword"
        autoComplete="new-password"
        required
        minLength={8}
        hint="At least 8 characters, with a letter and a number."
        error={fieldError(change.error, 'newPassword')}
      />
      <p className="text-small text-muted">
        You stay logged in here. Every other device is logged out.
      </p>
      <ErrorMessage error={change.error} />
      <Button type="submit" disabled={change.isPending}>
        {me.hasPassword ? 'Change password' : 'Set password'}
      </Button>
    </form>
  );
}

const THEME_NAMES = { system: 'Match my device', light: 'Light', dark: 'Dark' };
const ACCENT_NAMES = { green: 'Green', blue: 'Blue', plum: 'Plum', graphite: 'Graphite' };

function MiniPage({ scheme, accent }) {
  return (
    <span
      data-scheme={scheme}
      data-accent={accent}
      className="flex min-w-0 flex-1 gap-2 bg-canvas p-3"
    >
      <span className="w-1/4 space-y-1.5 rounded-sm bg-raised p-1.5">
        <span className="block h-1.5 rounded-full bg-accent" />
        <span className="block h-1.5 rounded-full bg-edge" />
      </span>
      <span className="flex-1 space-y-1.5 rounded-sm border border-line bg-surface p-2">
        <span className="block h-2 w-2/3 rounded-full bg-ink" />
        <span className="block h-1.5 rounded-full bg-muted" />
        <span className="block h-3 w-1/2 rounded-sm bg-accent" />
      </span>
    </span>
  );
}

const choiceClass =
  'block cursor-pointer rounded-lg border border-line bg-surface text-small font-medium hover:border-edge has-checked:border-accent has-checked:ring-1 has-checked:ring-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent';

function Choice({ name, value, current, onChoose }) {
  return (
    <input
      type="radio"
      name={name}
      value={value}
      checked={value === current}
      onChange={() => onChoose(value)}
      className="size-4 accent-accent"
    />
  );
}

export function AppearancePage() {
  const theme = useSyncExternalStore(subscribe, getTheme);
  const accent = useSyncExternalStore(subscribe, getAccent);
  return (
    <div className={`${cardClass} space-y-8 p-5 sm:p-6`}>
      <div>
        <h2 className="text-section">Appearance</h2>
        <p className="mt-1 text-small text-muted">Your choice is saved in this browser.</p>
      </div>
      <fieldset>
        <legend className="mb-3 text-card">Theme</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          {THEMES.map((name) => (
            <label key={name} className={`${choiceClass} overflow-hidden`}>
              <span aria-hidden="true" className="flex h-24 border-b border-line">
                {name !== 'dark' && <MiniPage scheme="light" accent={accent} />}
                {name !== 'light' && <MiniPage scheme="dark" accent={accent} />}
              </span>
              <span className="flex min-h-11 items-center gap-2.5 px-3">
                <Choice name="theme" value={name} current={theme} onChoose={saveTheme} />
                {THEME_NAMES[name]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-3 text-card">Accent colour</legend>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {ACCENTS.map((name) => (
            <label key={name} className={choiceClass}>
              <span className="flex min-h-11 items-center gap-2.5 px-3">
                <Choice name="accent" value={name} current={accent} onChoose={saveAccent} />
                <span className="flex-1">{ACCENT_NAMES[name]}</span>
                <span aria-hidden="true" data-accent={name} className="size-4 rounded-full bg-accent" />
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
