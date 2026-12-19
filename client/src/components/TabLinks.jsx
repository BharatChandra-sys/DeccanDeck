import { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router';

const tabClass = ({ isActive }) =>
  `-mb-px flex min-h-11 shrink-0 items-center border-b-2 text-small font-medium ${
    isActive ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'
  }`;

export function TabLinks({ label, links, className = '' }) {
  const nav = useRef(null);
  const { pathname } = useLocation();
  // On a phone the open tab can be out of sight, so it is moved to the middle.
  useEffect(() => {
    const tab = nav.current.querySelector('[aria-current="page"]');
    if (tab) {
      nav.current.scrollLeft = tab.offsetLeft - (nav.current.clientWidth - tab.offsetWidth) / 2;
    }
  }, [pathname]);
  return (
    <nav ref={nav} aria-label={label} className={`relative flex gap-6 overflow-x-auto border-b border-line ${className}`}>
      {links.map(({ to, label: text, end }) => (
        <NavLink key={to} to={to} end={end} className={tabClass}>
          {text}
        </NavLink>
      ))}
    </nav>
  );
}
