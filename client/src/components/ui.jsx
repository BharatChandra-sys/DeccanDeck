import { useId } from 'react';

const VARIANTS = {
  primary: 'bg-accent text-on-accent hover:opacity-90',
  secondary: 'border border-line bg-surface text-ink hover:border-muted',
  danger: 'border border-line bg-surface text-danger hover:border-danger',
};

export const buttonClass = (variant = 'primary') =>
  `inline-flex min-h-10 items-center justify-center rounded-md px-4 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]}`;

export const inputClass =
  'min-h-10 w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted disabled:opacity-60';

export function Button({ variant, type = 'button', ...props }) {
  return <button type={type} className={buttonClass(variant)} {...props} />;
}

export function Field({ label, hint, as: Control = 'input', error, ...props }) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <Control
        id={id}
        className={inputClass}
        aria-invalid={Boolean(error)}
        aria-describedby={note ? `${id}-note` : undefined}
        {...props}
      />
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? 'text-danger' : 'text-muted'}`}>
          {note}
        </p>
      )}
    </div>
  );
}

export const fieldError = (error, field) =>
  error?.details?.find((detail) => detail.field === field)?.message;

export function ErrorMessage({ error, onRetry }) {
  if (!error) return null;
  const general = error.details?.filter((detail) => !detail.field) ?? [];
  return (
    <div role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-sm text-danger">
      <p>{general[0]?.message ?? error.message}</p>
      {error.status >= 500 && error.requestId && (
        <p className="mt-1 break-all">Reference: {error.requestId}</p>
      )}
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-2 font-medium underline">
          Try again
        </button>
      )}
    </div>
  );
}

export function Loading({ label = 'Loading' }) {
  return (
    <p role="status" className="py-10 text-sm text-muted">
      {label}…
    </p>
  );
}

export function QueryState({ query, children }) {
  if (query.isPending) return <Loading />;
  if (query.isError && !query.data) {
    return <ErrorMessage error={query.error} onRetry={query.refetch} />;
  }
  return children(query.data);
}

export function Pagination({ pagination, onChange }) {
  const { page, totalPages } = pagination;
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center gap-4 text-sm">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <span className="tabular-nums text-muted">
        Page {page} of {totalPages}
      </span>
      <Button variant="secondary" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </nav>
  );
}
