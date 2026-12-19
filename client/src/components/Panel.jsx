import { Link } from 'react-router';
import { cardClass } from './ui.jsx';

export function Panel({ title, seeAll, as: Heading = 'h2', children }) {
  return (
    <section className={`${cardClass} overflow-hidden`}>
      <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 sm:px-5">
        <Heading className="text-card">{title}</Heading>
        {seeAll && (
          <Link
            to={seeAll}
            aria-label={`See all: ${title}`}
            className="inline-flex min-h-8 shrink-0 items-center text-small font-medium text-accent hover:underline"
          >
            See all
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function PanelNote({ children }) {
  return <p className="px-4 py-8 text-small text-muted sm:px-5">{children}</p>;
}
