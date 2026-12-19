import { useEffect, useId, useReducer, useRef } from 'react';
import { formatDateTime, formatTimeAgo } from '../services/format.js';

const VARIANTS = {
  primary: 'bg-accent-fill text-on-accent hover:opacity-90',
  secondary: 'border border-line bg-surface text-ink hover:border-edge',
  danger: 'border border-line bg-surface text-danger hover:border-danger',
  destructive: 'bg-danger-fill text-on-accent hover:opacity-90',
};

export const buttonClass = (variant = 'primary') =>
  `inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-small font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]}`;

export const inputClass =
  'min-h-10 w-full rounded-md border border-edge bg-surface px-3 py-2 text-body text-ink placeholder:text-muted disabled:border-line disabled:bg-raised sm:text-small';

export function Button({ variant, type = 'button', ...props }) {
  return <button type={type} className={buttonClass(variant)} {...props} />;
}

export const cardClass = 'rounded-lg border border-line bg-surface';

export function Segments({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-md border border-line bg-surface p-1">
      {Object.entries(options).map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === value}
          onClick={() => onChange(key)}
          className={`min-h-7.5 rounded-sm px-3 text-small font-medium ${
            key === value ? 'bg-raised text-ink' : 'text-muted hover:text-ink'
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function Tag({ children }) {
  return (
    <span className="rounded-full bg-raised px-2.5 py-1 text-caption font-medium">{children}</span>
  );
}

export function Modal({ title, onClose, children }) {
  const dialog = useRef(null);
  const titleId = useId();
  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-[calc(100%-2.5rem)] max-w-md rounded-lg border border-line bg-surface p-6 text-ink backdrop:bg-black/50"
    >
      <h2 id={titleId} className="mb-5 text-section wrap-anywhere">
        {title}
      </h2>
      {children}
    </dialog>
  );
}

export function ConfirmButton({ title, message, confirmLabel, onConfirm, ...props }) {
  const dialog = useRef(null);
  const titleId = useId();
  const messageId = useId();
  const confirm = () => {
    dialog.current.close();
    onConfirm();
  };
  return (
    <>
      <Button variant="danger" onClick={() => dialog.current.showModal()} {...props} />
      <dialog
        ref={dialog}
        role="alertdialog"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        className="m-auto w-[calc(100%-2.5rem)] max-w-md rounded-lg border border-line bg-surface p-6 text-ink backdrop:bg-black/50"
      >
        <h2 id={titleId} className="text-section wrap-anywhere">
          {title}
        </h2>
        <p id={messageId} className="mt-2 text-small text-muted">
          {message}
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={() => dialog.current.close()}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={confirm}>
            {confirmLabel}
          </Button>
        </div>
      </dialog>
    </>
  );
}

export function Field({ label, hint, as: Control = 'input', error, suffix, ...props }) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-small font-medium">
        {label}
      </label>
      <div className="relative">
        <Control
          id={id}
          className={suffix ? `${inputClass} pr-18` : inputClass}
          aria-invalid={Boolean(error)}
          aria-describedby={note ? `${id}-note` : undefined}
          {...props}
        />
        {suffix}
      </div>
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 text-small ${error ? 'text-danger' : 'text-muted'}`}>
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
    <div role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-small text-danger">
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

export function TimeAgo({ value }) {
  const [, refresh] = useReducer((count) => count + 1, 0);
  useEffect(() => {
    const timer = setInterval(refresh, 60_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <time dateTime={value} title={formatDateTime(value)}>
      {formatTimeAgo(value)}
    </time>
  );
}

const initials = (name = '') => {
  const words = name.trim().split(/\s+/);
  const picked = words.length > 1 ? [words[0], words.at(-1)] : words;
  return picked.map((word) => [...word][0] ?? '').join('').toUpperCase();
};

export function Avatar({ name }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-line text-caption font-semibold text-ink"
    >
      {initials(name)}
    </span>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className={`${cardClass} space-y-3 px-5 py-8 sm:px-6`}>
      <h2 className="text-card">{title}</h2>
      <div className="max-w-prose space-y-4 text-small text-muted">{children}</div>
    </div>
  );
}

export function Loading({ label = 'Loading' }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">{label}…</span>
      {['w-1/3', 'w-full', 'w-5/6', 'w-2/3'].map((width) => (
        <span key={width} className={`block h-5 animate-pulse rounded-md bg-raised ${width}`} />
      ))}
    </div>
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
    <nav aria-label="Pages" className="mt-6 flex items-center gap-4 text-small">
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
