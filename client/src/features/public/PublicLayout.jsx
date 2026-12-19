import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { Brand } from '../../components/Sidebar.jsx';
import { Icon } from '../../components/Icon.jsx';
import { buttonClass } from '../../components/ui.jsx';
import { useMe } from '../auth/authQueries.js';

export const CONTACT_URL = 'https://bharatchandra.me/contact';
export const CODE_URL = 'https://github.com/BharatChandra-sys/DeccanDeck';

const SECTIONS = [
  ['/#how', 'How it works'],
  ['/#uses', 'Who it is for'],
  ['/#features', 'Features'],
  ['/#data', 'Your data'],
];

const footerLink = 'inline-flex min-h-8 items-center text-muted hover:text-ink hover:underline';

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

function Header() {
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header
      className="sticky top-0 z-10 border-b border-line bg-surface"
      onKeyDown={(event) => event.key === 'Escape' && close()}
    >
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Brand to="/" />
        <nav aria-label="Main" className="hidden gap-7 text-small font-medium lg:flex">
          {SECTIONS.map(([to, label]) => (
            <Link key={to} to={to} className="public-link inline-flex min-h-10 items-center">
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <div className={me ? 'contents' : 'hidden gap-2 sm:flex'}>
            <EnterButtons />
          </div>
          {!me && (
            <Link to="/login" className={`${buttonClass('secondary')} sm:hidden`}>
              Log in
            </Link>
          )}
          <button
            type="button"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="public-menu"
            onClick={() => setOpen(!open)}
            className="grid size-10 place-items-center rounded-md hover:bg-raised lg:hidden"
          >
            <Icon name={open ? 'close' : 'menu'} className="size-5" />
          </button>
        </div>
      </div>
      <nav
        id="public-menu"
        aria-label="Menu"
        hidden={!open}
        className="public-menu border-t border-line px-4 py-3 sm:px-6 lg:hidden"
      >
        {SECTIONS.map(([to, label]) => (
          <Link key={to} to={to} onClick={close} className="flex min-h-11 items-center font-medium">
            {label}
          </Link>
        ))}
        {!me && (
          <Link to="/register" onClick={close} className={`${buttonClass()} mt-2 w-full sm:hidden`}>
            Create account
          </Link>
        )}
      </nav>
    </header>
  );
}

function FooterColumn({ title, children }) {
  return (
    <div>
      <h2 className="text-small font-semibold">{title}</h2>
      <ul className="mt-2 space-y-0.5 text-small">{children}</ul>
    </div>
  );
}

const FooterItem = ({ to, href, children }) => (
  <li>
    {to ? (
      <Link to={to} className={footerLink}>
        {children}
      </Link>
    ) : (
      <a href={href} className={footerLink}>
        {children}
      </a>
    )}
  </li>
);

function Footer() {
  const { data: me } = useMe();
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <Brand to="/" />
          <p className="mt-3 max-w-xs text-small text-muted">
            Issue management for small companies that build software.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          <FooterColumn title="Product">
            {SECTIONS.slice(0, 3).map(([to, label]) => (
              <FooterItem key={to} to={to}>
                {label}
              </FooterItem>
            ))}
            <FooterItem to={me ? '/home' : '/login'}>{me ? 'Go to workspace' : 'Log in'}</FooterItem>
          </FooterColumn>
          <FooterColumn title="Your rights">
            <FooterItem to="/privacy">Privacy policy</FooterItem>
            <FooterItem to="/terms">Terms and conditions</FooterItem>
            <FooterItem href={CONTACT_URL}>Contact</FooterItem>
          </FooterColumn>
          <FooterColumn title="Project">
            <FooterItem href={CODE_URL}>Source code</FooterItem>
            <FooterItem href={`${CODE_URL}/tree/main/docs`}>Documents</FooterItem>
            <FooterItem href={`${CODE_URL}/blob/main/CHANGELOG.md`}>What changed</FooterItem>
          </FooterColumn>
        </nav>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-x-8 gap-y-1 px-4 py-5 text-caption text-muted sm:px-6">
          <p>
            Made by{' '}
            <a href="https://bharatchandra.me" className="underline hover:text-ink">
              Bharat Chandra Bodapati
            </a>
          </p>
          <p>Free to use and change under the MIT licence</p>
        </div>
      </div>
    </footer>
  );
}

export function PublicLayout() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    const section = hash && document.getElementById(hash.slice(1));
    if (section) section.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash, key]);
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#content"
        className="sr-only z-20 rounded-md bg-ink px-4 py-2 text-canvas focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Header />
      <main id="content" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
