import { useEffect, useRef } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router';
import { useMe, useSignOut } from '../features/auth/authQueries.js';
import { isSearchShortcut } from '../services/keyboard.js';
import { Icon } from './Icon.jsx';
import { Brand, Sidebar } from './Sidebar.jsx';
import { ErrorMessage, Loading } from './ui.jsx';

export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const me = useMe();
  const signOut = useSignOut();
  const menu = useRef(null);

  useEffect(() => menu.current?.close(), [location.pathname]);

  // On window, so a page with its own search box handles the key first.
  useEffect(() => {
    const openSearch = (event) => {
      if (!isSearchShortcut(event)) return;
      event.preventDefault();
      navigate('/search');
    };
    window.addEventListener('keydown', openSearch);
    return () => window.removeEventListener('keydown', openSearch);
  }, [navigate]);

  if (me.isPending) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Loading />
      </div>
    );
  }
  if (me.isError) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16">
        <h1 className="mb-4 text-page">DeccanDeck did not load</h1>
        <ErrorMessage error={me.error} onRetry={me.refetch} />
      </main>
    );
  }
  if (!me.data) {
    const from = location.pathname + location.search;
    return <Navigate to="/login" state={{ from }} replace />;
  }

  const sidebar = (
    <Sidebar me={me.data} onSignOut={() => signOut.mutate()} isSigningOut={signOut.isPending} />
  );

  return (
    <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a
        href="#content"
        className="sr-only z-20 rounded-md bg-ink px-4 py-2 text-canvas focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <aside className="sticky top-0 hidden h-dvh border-r border-line bg-surface lg:block">
        {sidebar}
      </aside>
      <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-2 sm:px-6 lg:hidden">
        <Brand />
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => menu.current.showModal()}
          className="-mr-2 flex size-10 items-center justify-center rounded-md hover:bg-raised"
        >
          <Icon name="menu" />
        </button>
      </header>
      <dialog
        ref={menu}
        aria-label="Menu"
        onClick={(event) => event.target === menu.current && menu.current.close()}
        className="m-0 h-dvh overflow-hidden max-h-none w-72 max-w-[85vw] border-r border-line bg-surface text-ink backdrop:bg-black/50 lg:hidden"
      >
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => menu.current.close()}
          className="absolute top-4 right-3 z-10 flex size-10 items-center justify-center rounded-md text-muted hover:bg-raised"
        >
          <Icon name="close" />
        </button>
        {sidebar}
      </dialog>
      <main id="content" className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <ErrorMessage error={signOut.error} />
        <Outlet context={{ me: me.data }} />
      </main>
    </div>
  );
}
