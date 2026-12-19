import { useEffect, useState } from 'react';
import { cardClass } from '../../components/ui.jsx';
import { StatusBadge, STATUSES } from '../issues/issueLabels.jsx';

const STORY = [
  ['REPORTED', 'Asha', 'reported it: “The page stops after I type my card number.”'],
  ['TRIAGED', 'Ravi', 'marked it critical and assigned it to Meera.'],
  ['IN_PROGRESS', 'Meera', 'started work.'],
  ['RESOLVED', 'Meera', 'resolved it: “The page waited for a script that never loaded.”'],
  ['CLOSED', 'Asha', 'tried it again, and closed it.'],
];

const stillPreferred = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function IssueStory() {
  const [step, setStep] = useState(() => (stillPreferred() ? STORY.length - 1 : 0));
  const [playing, setPlaying] = useState(() => !stillPreferred());

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setTimeout(
      () => setStep((step + 1) % STORY.length),
      step === STORY.length - 1 ? 4500 : 2400,
    );
    return () => clearTimeout(timer);
  }, [playing, step]);

  const choose = (index) => {
    setPlaying(false);
    setStep(index);
  };

  return (
    <figure className={`${cardClass} p-5 shadow-lg shadow-ink/5 sm:p-6`}>
      <div className="flex items-start justify-between gap-4">
        <p className="text-card">Payment page freezes after entering a card</p>
        <span key={step} className="story-badge shrink-0">
          <StatusBadge status={STORY[step][0]} />
        </span>
      </div>

      <div className="relative mt-5">
        <div className="absolute inset-x-3 top-1/2 h-0.5 -translate-y-1/2 bg-line">
          <div
            className="h-full origin-left bg-accent transition-transform duration-500"
            style={{ transform: `scaleX(${step / (STORY.length - 1)})` }}
          />
        </div>
        <div role="group" aria-label="Steps of the example" className="relative flex justify-between">
          {STORY.map(([status], index) => (
            <button
              key={status}
              type="button"
              aria-label={STATUSES[status]}
              aria-pressed={index === step}
              onClick={() => choose(index)}
              className="grid size-8 place-items-center rounded-full"
            >
              <span
                className={`size-3.5 rounded-full border-2 transition duration-300 ${
                  index <= step ? 'border-accent bg-accent' : 'border-edge bg-surface'
                } ${index === step ? 'scale-125 ring-4 ring-accent/20' : ''}`}
              />
            </button>
          ))}
        </div>
      </div>

      <ol className="mt-4 space-y-3 text-small">
        {STORY.map(([status, name, text], index) => (
          <li
            key={status}
            aria-hidden={index > step}
            className={`transition duration-500 ${index > step ? 'translate-y-2 opacity-0' : ''} ${
              index === step ? '' : 'text-muted'
            }`}
          >
            <span className="font-medium">{name}</span> {text}
          </li>
        ))}
      </ol>

      <figcaption className="mt-5 flex items-center justify-between gap-4 border-t border-line pt-3 text-caption text-muted">
        An example issue and its history
        <button
          type="button"
          onClick={() => setPlaying(!playing)}
          className="min-h-8 rounded-md px-2 font-medium text-ink hover:bg-raised"
        >
          {playing ? 'Pause' : 'Play'}
        </button>
      </figcaption>
    </figure>
  );
}
