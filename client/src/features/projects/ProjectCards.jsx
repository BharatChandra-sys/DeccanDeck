import { Link } from 'react-router';
import { Icon } from '../../components/Icon.jsx';
import { cardClass } from '../../components/ui.jsx';
import { ROLES } from './roles.js';

const count = (number, one, many) => `${number} ${number === 1 ? one : many}`;

export function ProjectCards({ projects }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {projects.map((project) => (
        <li key={project.id}>
          <Link
            to={`/projects/${project.id}`}
            className={`${cardClass} group flex h-full flex-col gap-3 p-5 text-small hover:border-edge`}
          >
            <span className="flex items-start justify-between gap-3">
              <span className="min-w-0 text-card wrap-anywhere group-hover:underline">
                {project.name}
              </span>
              <span className="pt-0.5 text-muted">{ROLES[project.role]}</span>
            </span>
            <span className="line-clamp-2 text-muted">
              {project.description || 'No description.'}
            </span>
            <span className="mt-auto flex items-center justify-between gap-3 pt-3 text-muted">
              <span className="flex items-center gap-2">
                <Icon name="issues" className="size-4" />
                {count(project.openIssues, 'open issue', 'open issues')}
              </span>
              <span className="flex items-center gap-2">
                <Icon name="members" className="size-4" />
                {count(project.memberCount, 'person', 'people')}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
