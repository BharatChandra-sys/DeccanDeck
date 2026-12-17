const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const dateOnly = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const UNITS = [
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
];

export function formatTimeAgo(value) {
  const seconds = (Date.now() - new Date(value)) / 1000;
  if (seconds < 60) return 'just now';
  if (seconds >= 30 * 86_400) return formatDate(value);
  const [unit, size] = UNITS.find(([, unitSeconds]) => seconds >= unitSeconds);
  return relative.format(-Math.floor(seconds / size), unit);
}

export const formatDateTime = (value) => dateTime.format(new Date(value));
export const formatDate = (value) => dateOnly.format(new Date(value));
