import { useState } from 'react';

const LONG_TEXT = 1200;

// Shows code blocks and headings from GitHub text. Everything else stays plain text.
function TextBlock({ text }) {
  return text
    .trim()
    .split('\n')
    .map((line, index) => {
      const heading = line.match(/^#{1,6}\s+(.+)/);
      if (heading) {
        return (
          <span key={index} className="mt-3 block font-semibold">
            {heading[1]}
          </span>
        );
      }
      return (
        <span key={index} className="block min-h-[1lh]">
          {line}
        </span>
      );
    });
}

export function IssueDescription({ text }) {
  const [isOpen, setIsOpen] = useState(false);
  if (!text) return <p className="text-muted">No details were given.</p>;

  const isLong = text.length > LONG_TEXT;
  const parts = text.split(/^```[^\n]*\n([\s\S]*?)(?:^```[ \t]*$|(?![\s\S]))/m);
  return (
    <div className="max-w-prose">
      <div
        className={`relative space-y-4 whitespace-pre-wrap wrap-anywhere ${
          isLong && !isOpen ? 'max-h-80 overflow-hidden' : ''
        }`}
      >
        {parts.map((part, index) => {
          if (!part.trim()) return null;
          return index % 2 === 1 ? (
            <pre
              key={index}
              tabIndex={0}
              className="overflow-x-auto rounded-md bg-raised p-4 font-mono text-small whitespace-pre"
            >
              {part.trimEnd()}
            </pre>
          ) : (
            <div key={index}>
              <TextBlock text={part} />
            </div>
          );
        })}
        {isLong && !isOpen && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-surface to-transparent"
          />
        )}
      </div>
      {isLong && (
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="mt-3 min-h-8 text-small font-medium text-accent underline"
        >
          {isOpen ? 'Show less' : 'Show all details'}
        </button>
      )}
    </div>
  );
}
