import { Link, NavLink, Outlet, useOutletContext, useParams } from 'react-router';
import { ErrorMessage, Loading } from '../../components/ui.jsx';
import { useProject } from './projectQueries.js';

const tabClass = ({ isActive }) =>
  `-mb-px border-b-2 py-3 text-sm font-medium ${
    isActive ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'
  }`;

export function ProjectLayout() {
  const { projectId } = useParams();
  const { me } = useOutletContext();
  const query = useProject(projectId);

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
      <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
      {project.archivedAt && (
        <p className="mt-2 text-sm text-warn">This project is archived. You can read it, not change it.</p>
      )}
      <nav aria-label="Project" className="mt-5 mb-8 flex gap-6 border-b border-line">
        <NavLink to={`/projects/${project.id}`} end className={tabClass}>
          Overview
        </NavLink>
        <NavLink to={`/projects/${project.id}/issues`} className={tabClass}>
          Issues
        </NavLink>
        <NavLink to={`/projects/${project.id}/settings`} className={tabClass}>
          {project.role === 'owner' ? 'Members and settings' : 'Members'}
        </NavLink>
      </nav>
      <Outlet context={{ me, project }} />
    </>
  );
}
