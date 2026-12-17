import { Link, NavLink, useMatch } from 'react-router';
import { useProjects } from '../features/projects/projectQueries.js';
import { Icon } from './Icon.jsx';
import { ThemeSwitch } from './ThemeSwitch.jsx';
import { Avatar } from './ui.jsx';

const itemClass = ({ isActive }) =>
  `flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium ${
    isActive ? 'bg-accent-soft text-ink' : 'text-muted hover:bg-raised hover:text-ink'
  }`;

export const projectLinks = (projectId) => [
  { to: `/projects/${projectId}`, label: 'Overview', icon: 'overview', end: true },
  { to: `/projects/${projectId}/issues`, label: 'Issues', icon: 'issues' },
  { to: `/projects/${projectId}/board`, label: 'Board', icon: 'board' },
  { to: `/projects/${projectId}/activity`, label: 'Activity', icon: 'clock' },
  { to: `/projects/${projectId}/github`, label: 'GitHub', icon: 'download' },
  { to: `/projects/${projectId}/settings`, label: 'Members and settings', icon: 'members' },
];

export function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
      <span
        aria-hidden="true"
        className="flex size-8 items-center justify-center rounded-md bg-accent text-on-accent"
      >
        <Icon name="check" className="size-4.5" />
      </span>
      DeccanDesk
    </Link>
  );
}

export function Sidebar({ me, onSignOut, isSigningOut }) {
  const projectId = useMatch('/projects/:projectId/*')?.params.projectId;
  const projects = useProjects({ page: 1, archived: false });

  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto p-4">
      <div className="px-2 pt-1">
        <Brand />
      </div>
      <nav aria-label="Main" className="flex-1 space-y-6">
        <NavLink to="/" end className={itemClass}>
          <Icon name="projects" />
          All projects
        </NavLink>
        {projectId && (
          <div className="space-y-1">
            <p className="px-3 pb-1 text-xs font-medium text-muted">This project</p>
            {projectLinks(projectId).map(({ to, label, icon, end }) => (
              <NavLink key={to} to={to} end={end} className={itemClass}>
                <Icon name={icon} />
                {label}
              </NavLink>
            ))}
          </div>
        )}
        {projects.data?.projects.length > 0 && (
          <div className="space-y-1">
            <p className="px-3 pb-1 text-xs font-medium text-muted">Switch project</p>
            {projects.data.projects.slice(0, 8).map((project) => (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                aria-current={project.id === projectId ? 'true' : undefined}
                className={`flex min-h-9 items-center gap-3 rounded-md px-3 text-sm hover:bg-raised ${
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
      <div className="space-y-4 border-t border-line pt-4">
        <ThemeSwitch />
        <div className="flex items-center gap-3 px-1">
          <Avatar name={me.name} />
          <div className="min-w-0 flex-1 text-sm">
            <p className="truncate font-medium">{me.name}</p>
            <p className="truncate text-xs text-muted">{me.email}</p>
          </div>
          <button
            type="button"
            aria-label="Log out"
            title="Log out"
            onClick={onSignOut}
            disabled={isSigningOut}
            className="flex size-9 items-center justify-center rounded-md text-muted hover:bg-raised hover:text-ink"
          >
            <Icon name="logout" />
          </button>
        </div>
      </div>
    </div>
  );
}
