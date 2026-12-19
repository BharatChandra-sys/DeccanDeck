import { Link } from 'react-router';
import { buttonClass } from '../../components/ui.jsx';
import { useTitle } from '../../services/useTitle.js';
import { useMe } from '../auth/authQueries.js';

const LEGS = [-9, 0, 9];

function Bug() {
  return (
    <g className="lost-bug">
      <g className="lost-bug-turn">
        {LEGS.map((x, index) => (
          <g key={x} className={index % 2 ? 'lost-leg lost-leg-late' : 'lost-leg'} stroke="currentColor">
            <path d={`M${x} -8 l-4 8`} />
            <path d={`M${x} -8 l4 8`} />
          </g>
        ))}
        <path d="M16 -20 q6 -10 12 -9 M14 -21 q2 -11 8 -13" stroke="currentColor" />
        <circle cx="16" cy="-14" r="7" fill="currentColor" stroke="none" />
        <ellipse cx="0" cy="-15" rx="16" ry="11" className="fill-accent" stroke="none" />
        <path d="M-3 -26 q5 11 0 22" className="stroke-surface" />
        <circle cx="18" cy="-16" r="1.6" className="fill-surface" stroke="none" />
      </g>
    </g>
  );
}

function Scene() {
  return (
    <svg
      viewBox="0 0 560 220"
      aria-hidden="true"
      fill="none"
      strokeWidth="2.5"
      strokeLinecap="round"
      className="mx-auto w-full max-w-xl text-ink"
    >
      <g className="fill-raised stroke-edge text-[150px] font-semibold" textAnchor="middle">
        {['4', '0', '4'].map((digit, index) => (
          <text key={index} x={130 + index * 150} y="172" className="lost-digit" style={{ '--order': index }}>
            {digit}
          </text>
        ))}
      </g>
      <path d="M20 190 H540" className="stroke-line" />
      <g transform="translate(0 189)">
        <Bug />
      </g>
      <g className="lost-glass">
        <g className="lost-glass-bob">
          <circle cx="0" cy="165" r="27" className="fill-accent/10 stroke-ink" strokeWidth="5" />
          <path d="M-19 146 L-42 121" className="stroke-ink" strokeWidth="8" />
        </g>
      </g>
    </svg>
  );
}

export function NotFoundPage() {
  useTitle('Page not found');
  const { data: me } = useMe();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-14 text-center sm:px-6 sm:py-20">
      <Scene />
      <h1 className="mt-8 text-page">This page got away</h1>
      <p className="mt-3 max-w-md text-small text-muted">
        We looked, but there is nothing at this address. It may be misspelled, or the page was moved.
      </p>
      <Link to={me ? '/home' : '/'} className={`${buttonClass()} mt-7`}>
        {me ? 'Go to workspace' : 'Go to the start page'}
      </Link>
    </div>
  );
}
