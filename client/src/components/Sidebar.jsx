import { Link, NavLink, useMatch } from 'react-router';
import { useNotifications } from '../features/my/myQueries.js';
import { useProjects } from '../features/projects/projectQueries.js';
import { Icon } from './Icon.jsx';
import { Logo } from './Logo.jsx';
import { ThemeSwitch } from './ThemeSwitch.jsx';
import { Avatar } from './ui.jsx';

const itemClass = ({ isActive }) =>
  `flex min-h-9 items-center gap-3 rounded-md px-3 text-small font-medium ${
    isActive ? 'bg-raised text-ink' : 'text-muted hover:bg-raised hover:text-ink'
  }`;

const groupTitle = 'px-3 pb-1 text-caption font-medium text-muted';

export const projectLinks = (projectId) =>
  [
    ['', 'Overview', 'overview', true],
    ['/issues', 'Issues', 'issues'],
    ['/board', 'Board', 'board'],
    ['/github', 'GitHub', 'download'],
    ['/calendar', 'Calendar', 'calendar'],
    ['/reports', 'Reports', 'reports'],
    ['/activity', 'Activity', 'clock'],
    ['/members', 'Members', 'members'],
    ['/settings', 'Settings', 'settings'],
  ].map(([path, label, icon, end]) => ({ to: `/projects/${projectId}${path}`, label, icon, end }));

export function Brand({ to = '/home' }) {
  return (
    <Link to={to} className="inline-flex min-h-8 items-center gap-2.5 text-card">
      <Logo />
      DeccanDeck
    </Link>
  );
}

function Item({ to, icon, end, children }) {
  return (
    <NavLink to={to} end={end} className={itemClass}>
      {({ isActive }) => (
        <>
          <Icon name={icon} className={`size-5 ${isActive ? 'text-accent' : ''}`} />
          {children}
        </>
      )}
    </NavLink>
  );
}

function UnreadCount() {
  const { data } = useNotifications('unread=true&limit=1');
  if (!data?.unreadCount) return null;
  return (
    <span className="ml-auto rounded-full bg-accent-fill px-2 py-0.5 text-caption font-semibold tabular-nums text-on-accent">
      {data.unreadCount > 99 ? '99+' : data.unreadCount}
      <span className="sr-only"> unread</span>
    </span>
  );
}

export function Sidebar({ me, onSignOut, isSigningOut }) {
  const match = useMatch('/projects/:projectId/*')?.params.projectId;
  const projectId = match === 'new' ? undefined : match;
  const projects = useProjects({ page: 1, archived: false });

  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pt-5 pb-4">
        <Brand />
      </div>
      <nav aria-label="Main" className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-4">
        <div className="space-y-0.5">
          <Item to="/home" icon="home">
            Home
          </Item>
          <Item to="/my-issues" icon="person">
            My issues
          </Item>
          <Item to="/notifications" icon="bell">
            Notifications
            <UnreadCount />
          </Item>
          <Item to="/search" icon="search">
            Search
          </Item>
          <Item to="/projects" end icon="projects">
            Projects
          </Item>
          <Item to="/organisations" icon="members">
            Organisations
          </Item>
        </div>
        {projectId && (
          <div className="space-y-0.5">
            <p className={groupTitle}>This project</p>
            {projectLinks(projectId).map(({ to, label, icon, end }) => (
              <Item key={to} to={to} end={end} icon={icon}>
                {label}
              </Item>
            ))}
          </div>
        )}
        {projects.data?.projects.length > 0 && (
          <div className="space-y-0.5">
            <p className={groupTitle}>Switch project</p>
            {projects.data.projects.slice(0, 6).map((project) => (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                aria-current={project.id === projectId ? 'true' : undefined}
                className={`flex min-h-9 items-center gap-3 rounded-md px-3 text-small hover:bg-raised ${
                  project.id === projectId ? 'font-medium text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`mx-1.5 size-2 shrink-0 rounded-full ${
                    project.id === projectId ? 'bg-accent' : 'bg-line'
                  }`}
                />
                <span className="truncate">{project.name}</span>
              </Link>
            ))}
          </div>
        )}
      </nav>
      <div className="space-y-2 border-t border-line p-4">
        <Item to="/help" icon="help">
          Help
        </Item>
        <ThemeSwitch />
        <div className="flex items-center gap-1">
          <Link
            to="/account"
            className="flex min-w-0 flex-1 items-center gap-3 rounded-md p-1.5 hover:bg-raised"
          >
            <Avatar name={me.name} />
            <span className="min-w-0">
              <span className="block truncate text-small font-medium">{me.name}</span>
              <span className="block text-caption text-muted">Your account</span>
            </span>
          </Link>
          <button
            type="button"
            aria-label="Log out"
            title="Log out"
            onClick={onSignOut}
            disabled={isSigningOut}
            className="flex size-10 shrink-0 items-center justify-center rounded-md text-muted hover:bg-raised hover:text-ink"
          >
            <Icon name="logout" />
          </button>
        </div>
      </div>
    </div>
  );
}
