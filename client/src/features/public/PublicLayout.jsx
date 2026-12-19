import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { Brand } from '../../components/Sidebar.jsx';
import { buttonClass } from '../../components/ui.jsx';
import { useMe } from '../auth/authQueries.js';

export const CONTACT_URL = 'https://bharatchandra.me/contact';
export const CODE_URL = 'https://github.com/BharatChandra-sys/DeccanDeck';

const linkClass = 'inline-flex min-h-8 items-center hover:text-ink hover:underline';

export function EnterButtons() {
  const { data: me } = useMe();
  if (me) {
    return (
      <Link to="/home" className={buttonClass()}>
        Go to workspace
      </Link>
    );
  }
  return (
    <>
      <Link to="/login" className={buttonClass('secondary')}>
        Log in
      </Link>
      <Link to="/register" className={buttonClass()}>
        Create account
      </Link>
    </>
  );
}

export function PublicLayout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#content"
        className="sr-only z-20 rounded-md bg-ink px-4 py-2 text-canvas focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <Brand to="/" />
          <div className="flex items-center gap-2">
            <EnterButtons />
          </div>
        </div>
      </header>
      <main id="content" className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-6 text-small text-muted sm:px-6">
          <p>Made by Bharat Chandra Bodapati</p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-1">
            <Link to="/privacy" className={linkClass}>
              Privacy policy
            </Link>
            <Link to="/terms" className={linkClass}>
              Terms and conditions
            </Link>
            <a href={CODE_URL} className={linkClass}>
              Source code
            </a>
            <a href={CONTACT_URL} className={linkClass}>
              Contact
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
