import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { useMe, useSignOut } from '../features/auth/authQueries.js';
import { Avatar, ErrorMessage, Loading } from './ui.jsx';

export function AppLayout() {
  const location = useLocation();
  const me = useMe();
  const signOut = useSignOut();

  if (me.isPending) return <div className="px-5"><Loading /></div>;
  if (me.isError) {
    return (
      <main className="mx-auto max-w-lg px-5 py-16">
        <ErrorMessage error={me.error} onRetry={me.refetch} />
      </main>
    );
  }
  if (!me.data) {
    const from = location.pathname + location.search;
    return <Navigate to="/login" state={{ from }} replace />;
  }

  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <Link to="/" className="font-semibold tracking-tight">
            DeccanDesk
          </Link>
          <div className="flex min-w-0 items-center gap-4 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <Avatar name={me.data.name} />
              <span className="truncate text-muted">{me.data.name}</span>
            </span>
            <button
              type="button"
              onClick={() => signOut.mutate()}
              disabled={signOut.isPending}
              className="shrink-0 py-2 font-medium hover:underline"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8">
        <ErrorMessage error={signOut.error} />
        <Outlet context={{ me: me.data }} />
      </main>
    </>
  );
}
