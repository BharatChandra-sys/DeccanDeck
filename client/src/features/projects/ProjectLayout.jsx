import { Link, Outlet, useLocation, useOutletContext, useParams } from 'react-router';
import { Icon } from '../../components/Icon.jsx';
import { projectLinks } from '../../components/Sidebar.jsx';
import { TabLinks } from '../../components/TabLinks.jsx';
import { buttonClass, ErrorMessage, Loading } from '../../components/ui.jsx';
import { useTitle } from '../../services/useTitle.js';
import { useGithubUpdates } from '../github/githubQueries.js';
import { useProject } from './projectQueries.js';
import { canActAs } from './roles.js';

function GithubUpdates({ project }) {
  useGithubUpdates(project);
  return null;
}

function ArchivedNote({ project }) {
  return (
    <p className="mt-3 rounded-md bg-raised px-4 py-3 text-small">
      This project is archived. You can read it, not change it.{' '}
      {project.role === 'owner' && (
        <Link
          to={`/projects/${project.id}/settings/archive`}
          className="font-medium text-accent underline"
        >
          Restore it in Settings
        </Link>
      )}
    </p>
  );
}

export function ProjectLayout() {
  const { projectId } = useParams();
  const { me } = useOutletContext();
  const { pathname } = useLocation();
  const query = useProject(projectId);
  const links = projectLinks(projectId);
  const isReporting = pathname.endsWith('/issues/new');
  const isOneIssue = /\/issues\/[^/]+$/.test(pathname);
  const page = links.find(({ to, end }) => !end && pathname.startsWith(to)) ?? links[0];
  useTitle(query.data && !isOneIssue ? `${page.label}, ${query.data.name}` : null);

  if (query.isPending) return <Loading />;
  if (query.isError && !query.data) {
    return (
      <div className="max-w-3xl space-y-4">
        <h1 className="text-page">Project unavailable</h1>
        <ErrorMessage error={query.error} onRetry={query.refetch} />
        <Link to="/projects" className={buttonClass('secondary')}>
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
        <h1 className="min-w-0 text-page wrap-anywhere">{project.name}</h1>
        {canActAs(project, 'member') && !isReporting && (
          <Link to={`/projects/${project.id}/issues/new`} className={buttonClass()}>
            <Icon name="plus" className="size-4" />
            Report issue
          </Link>
        )}
      </div>
      {project.archivedAt && <ArchivedNote project={project} />}
      <TabLinks label="Project" links={links} className="mt-3 lg:hidden" />
      <div className="mt-6">
        <Outlet context={{ me, project }} />
      </div>
    </>
  );
}
