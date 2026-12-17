import { Link, NavLink, Outlet, useMatch, useOutletContext, useParams } from 'react-router';
import { Icon } from '../../components/Icon.jsx';
import { projectLinks } from '../../components/Sidebar.jsx';
import { buttonClass, ErrorMessage, Loading } from '../../components/ui.jsx';
import { useGithubUpdates } from '../github/githubQueries.js';
import { useProject } from './projectQueries.js';
import { canActAs } from './roles.js';

const tabClass = ({ isActive }) =>
  `-mb-px shrink-0 border-b-2 py-3 text-sm font-medium ${
    isActive ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'
  }`;

function GithubUpdates({ project }) {
  useGithubUpdates(project);
  return null;
}

export function ProjectLayout() {
  const { projectId } = useParams();
  const { me } = useOutletContext();
  const query = useProject(projectId);
  const isReporting = useMatch('/projects/:projectId/issues/new');

  if (query.isPending) return <Loading />;
  if (query.isError) {
    return (
      <div className="max-w-lg space-y-4">
        <ErrorMessage error={query.error} onRetry={query.refetch} />
        <Link to="/" className="text-sm underline">
          Back to your projects
        </Link>
      </div>
    );
  }

  const project = query.data;
  return (
    <>
      <GithubUpdates project={project} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="min-w-0 text-2xl font-semibold tracking-tight wrap-anywhere">
          {project.name}
        </h1>
        {canActAs(project, 'member') && !isReporting && (
          <Link to={`/projects/${project.id}/issues/new`} className={buttonClass()}>
            <Icon name="plus" className="size-4" />
            Report issue
          </Link>
        )}
      </div>
      {project.archivedAt && (
        <p className="mt-2 text-sm text-warn">This project is archived. You can read it, not change it.</p>
      )}
      <nav
        aria-label="Project"
        className="mt-4 flex gap-6 overflow-x-auto border-b border-line lg:hidden"
      >
        {projectLinks(project.id).map(({ to, label, end }) => (
          <NavLink key={to} to={to} end={end} className={tabClass}>
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-6">
        <Outlet context={{ me, project }} />
      </div>
    </>
  );
}
