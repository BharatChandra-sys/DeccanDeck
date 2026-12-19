export function Logo({ className = 'size-7' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`shrink-0 text-accent ${className}`}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M4.5 2H12a10 10 0 0 1 0 20H4.5A2.5 2.5 0 0 1 2 19.5v-15A2.5 2.5 0 0 1 4.5 2zM6.5 17.5H17V7h-3.5v3.5H10V14H6.5z"
      />
    </svg>
  );
}
