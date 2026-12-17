import { useState } from 'react';
import { Button, ErrorMessage, Field } from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { STATUSES } from './issueLabels.jsx';
import { useIssueAction } from './issueQueries.js';

// Decides which buttons to show. The server enforces the same rules.
function availableMoves(issue, project, me) {
  const isOwner = project.role === 'owner';
  const canWork = isOwner || issue.assignee?.id === me.id;
  const canReview = isOwner || issue.reporter?.id === me.id;
  const moves = {
    REPORTED: [{ status: 'TRIAGED', label: 'Mark as triaged' }],
    TRIAGED: canWork ? [{ status: 'IN_PROGRESS', label: 'Start work' }] : [],
    IN_PROGRESS: canWork
      ? [{ status: 'RESOLVED', label: 'Mark as resolved', ask: 'What fixed it? (optional)' }]
      : [],
    RESOLVED: canReview
      ? [
          { status: 'CLOSED', label: 'Close issue' },
          { status: 'IN_PROGRESS', label: 'Reopen', ask: 'Why is it being reopened?', required: true },
        ]
      : [],
    CLOSED: [],
  };
  return moves[issue.status];
}

const WAITING_FOR = {
  TRIAGED: 'Waiting for the assignee or project owner to start work.',
  IN_PROGRESS: 'The assignee or project owner can mark this as resolved.',
  RESOLVED: 'Waiting for the reporter or project owner to close or reopen it.',
  CLOSED: 'This issue is closed and can no longer be edited.',
};

function Steps({ status }) {
  const keys = Object.keys(STATUSES);
  const current = keys.indexOf(status);
  return (
    <ol className="grid grid-cols-5 gap-1">
      {keys.map((key, index) => (
        <li key={key} aria-current={key === status ? 'step' : undefined}>
          <span
            aria-hidden="true"
            className={`block h-1.5 rounded-xs ${index <= current ? 'bg-accent' : 'bg-line'}`}
          />
          <span
            className={`mt-2 block text-xs sm:text-sm ${
              key === status ? 'font-semibold' : 'text-muted'
            }`}
          >
            {STATUSES[key]}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function IssueWorkflow({ issue, project, me, readOnly }) {
  const [asking, setAsking] = useState(null);
  const transition = useIssueAction(
    issue,
    (input) => api.post(`/issues/${issue.id}/transitions`, input),
    'Status updated',
  );
  const moves = readOnly ? [] : availableMoves(issue, project, me);

  const move = (status, reason) =>
    transition.mutate(
      { status, ...(reason && { reason }) },
      { onSuccess: () => setAsking(null) },
    );

  const submitReason = (event) => {
    event.preventDefault();
    move(asking.status, new FormData(event.currentTarget).get('reason').trim());
  };

  return (
    <section aria-label="Status" className="space-y-5">
      <Steps status={issue.status} />
      {asking ? (
        <form onSubmit={submitReason} className="max-w-xl space-y-4">
          <Field
            label={asking.ask}
            name="reason"
            as="textarea"
            rows={3}
            minLength={3}
            maxLength={1000}
            required={asking.required}
            autoFocus
          />
          <div className="flex gap-3">
            <Button type="submit" disabled={transition.isPending}>
              {asking.label}
            </Button>
            <Button variant="secondary" onClick={() => setAsking(null)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {moves.map((option, index) => (
            <Button
              key={option.status}
              variant={index === 0 ? 'primary' : 'secondary'}
              disabled={transition.isPending}
              onClick={() => (option.ask ? setAsking(option) : move(option.status))}
            >
              {option.label}
            </Button>
          ))}
          {!readOnly && moves.length === 0 && (
            <p className="text-sm text-muted">{WAITING_FOR[issue.status]}</p>
          )}
        </div>
      )}
      <ErrorMessage error={transition.error} />
    </section>
  );
}
