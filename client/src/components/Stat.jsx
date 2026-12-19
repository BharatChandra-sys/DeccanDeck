import { Link } from 'react-router';
import { Icon } from './Icon.jsx';
import { cardClass } from './ui.jsx';

export function Stat({ label, value, icon, to, isUrgent }) {
  const tone = isUrgent ? 'text-danger' : '';
  return (
    <div className={`${cardClass} relative p-4 sm:p-5 ${to ? 'group hover:border-edge' : ''}`}>
      <dt className="flex items-start justify-between gap-2 text-small text-muted">
        {to ? (
          <Link to={to} className="group-hover:text-ink group-hover:underline after:absolute after:inset-0">
            {label}
          </Link>
        ) : (
          label
        )}
        {icon && <Icon name={icon} className={`size-5 ${tone}`} />}
      </dt>
      <dd className={`mt-2 text-figure ${tone}`}>{value}</dd>
    </div>
  );
}
