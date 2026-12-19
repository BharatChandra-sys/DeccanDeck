import { today } from '../../services/format.js';

export const STATUSES = {
  REPORTED: 'Reported',
  TRIAGED: 'Triaged',
  IN_PROGRESS: 'In progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

const FINISHED = ['RESOLVED', 'CLOSED'];
const pickStatuses = (finished) =>
  Object.fromEntries(
    Object.entries(STATUSES).filter(([status]) => FINISHED.includes(status) === finished),
  );

export const STATUSES_BY_STATE = {
  open: pickStatuses(false),
  finished: pickStatuses(true),
  all: STATUSES,
};

export const STATES = { open: 'Open', finished: 'Finished', all: 'All' };

export const SORTS = {
  '-createdAt': 'Newest first',
  createdAt: 'Oldest first',
  '-priority': 'Highest priority',
  priority: 'Lowest priority',
  dueDate: 'Due soonest',
};

export const isOverdue = ({ dueDate, status, archivedAt }) =>
  Boolean(dueDate) &&
  !archivedAt &&
  !FINISHED.includes(status) &&
  dueDate < today();

export const LEVELS = { CRITICAL: 'Critical', HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low' };

const STATUS_STYLE = {
  REPORTED: 'text-muted',
  TRIAGED: 'text-muted',
  IN_PROGRESS: 'text-warn',
  RESOLVED: 'text-done',
  CLOSED: 'text-muted',
};

const STATUS_SHAPES = {
  REPORTED: <circle cx="8" cy="8" r="5.5" strokeDasharray="2.6 2.2" />,
  TRIAGED: <circle cx="8" cy="8" r="5.5" />,
  IN_PROGRESS: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M8 5a3 3 0 0 1 0 6z" fill="currentColor" stroke="none" />
    </>
  ),
  RESOLVED: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M5.6 8.200l1.700 1.700 3.200-3.500" />
    </>
  ),
  CLOSED: (
    <>
      <circle cx="8" cy="8" r="6.200" fill="currentColor" stroke="none" />
      <path d="M5.600 8.200l1.700 1.700 3.200-3.500" className="stroke-surface" />
    </>
  ),
};

export function StatusIcon({ status }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`size-4 shrink-0 ${STATUS_STYLE[status]}`}
    >
      {STATUS_SHAPES[status]}
    </svg>
  );
}

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full bg-current/8 py-1 pr-2.5 pl-1.5 text-caption font-medium whitespace-nowrap ${STATUS_STYLE[status]}`}
    >
      <StatusIcon status={status} />
      {STATUSES[status]}
    </span>
  );
}

const BARS = { LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 };
const LEVEL_STYLE = { CRITICAL: 'text-danger', HIGH: 'text-warn' };

export function PriorityIcon({ value }) {
  return (
    <svg
      viewBox="0 0 16 16"
      role="img"
      aria-label={`${LEVELS[value]} priority`}
      className={`size-4 shrink-0 ${LEVEL_STYLE[value] ?? 'text-muted'}`}
    >
      {[1, 2, 3, 4].map((bar) => (
        <rect
          key={bar}
          x={bar * 4 - 3.5}
          y={13.5 - bar * 3}
          width="2.600"
          height={bar * 3}
          rx="0.800"
          fill="currentColor"
          opacity={bar <= BARS[value] ? 1 : 0.25}
        />
      ))}
    </svg>
  );
}

export const options = (labels) =>
  Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));
