export const LABEL_COLORS = {
  blue: { name: 'Blue', dot: 'bg-blue-500' },
  gray: { name: 'Grey', dot: 'bg-gray-500' },
  green: { name: 'Green', dot: 'bg-green-600' },
  orange: { name: 'Orange', dot: 'bg-orange-600' },
  pink: { name: 'Pink', dot: 'bg-pink-500' },
  purple: { name: 'Purple', dot: 'bg-purple-500' },
  red: { name: 'Red', dot: 'bg-red-600' },
  teal: { name: 'Teal', dot: 'bg-teal-600' },
};

function Dot({ color }) {
  return (
    <span
      aria-hidden="true"
      className={`size-2 shrink-0 rounded-full ${LABEL_COLORS[color].dot}`}
    />
  );
}

export function LabelChip({ label }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-0.5 text-caption font-medium text-ink">
      <Dot color={label.color} />
      <span className="truncate">{label.name}</span>
    </span>
  );
}

export function IssueLabels({ issue, labels, className = '' }) {
  const shown = labels?.filter((label) => issue.labels.includes(label.id)) ?? [];
  if (shown.length === 0) return null;
  return (
    <span className={`flex flex-wrap gap-1.5 ${className}`}>
      {shown.map((label) => (
        <LabelChip key={label.id} label={label} />
      ))}
    </span>
  );
}

// Without `value` the checkboxes belong to the form around them.
export function LabelPicker({ labels, value, onToggle, disabled }) {
  return (
    <div className="flex flex-wrap gap-2">
      {labels.map((label) => (
        <label
          key={label.id}
          className="relative flex min-h-8 cursor-pointer items-center gap-2 rounded-full border border-edge bg-surface px-3 text-caption font-medium has-checked:border-accent has-checked:bg-accent-soft has-checked:ring-1 has-checked:ring-accent has-disabled:cursor-default has-disabled:opacity-60 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
        >
          <input
            type="checkbox"
            name="labels"
            value={label.id}
            disabled={disabled}
            className="sr-only"
            {...(value && {
              checked: value.includes(label.id),
              onChange: () => onToggle(label.id),
            })}
          />
          <Dot color={label.color} />
          {label.name}
        </label>
      ))}
    </div>
  );
}
