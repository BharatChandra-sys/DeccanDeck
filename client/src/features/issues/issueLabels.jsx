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

export const isOverdue = ({ dueDate, status, archivedAt }) =>
  Boolean(dueDate) &&
  !archivedAt &&
  !FINISHED.includes(status) &&
  dueDate < new Date().toLocaleDateString('en-CA');

export const LEVELS = { CRITICAL: 'Critical', HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low' };

const LEVEL_TONE = { CRITICAL: 'font-medium text-danger', HIGH: 'font-medium text-warn' };

export function Level({ value }) {
  return <span className={LEVEL_TONE[value] ?? 'text-muted'}>{LEVELS[value]}</span>;
}

export function StatusTrack({ status }) {
  const keys = Object.keys(STATUSES);
  const current = keys.indexOf(status);
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden="true" className="flex gap-0.5">
        {keys.map((key, index) => (
          <span
            key={key}
            className={`h-1.5 w-3 rounded-xs ${index <= current ? 'bg-accent' : 'bg-line'}`}
          />
        ))}
      </span>
      {STATUSES[status]}
    </span>
  );
}

export const options = (labels) =>
  Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));
