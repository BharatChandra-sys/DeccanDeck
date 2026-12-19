import { useState } from 'react';
import { Button, ErrorMessage } from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { STATUSES } from './issueLabels.jsx';
import { availableMoves } from './issueMoves.js';
import { useIssueAction } from './issueQueries.js';
import { ReasonForm } from './ReasonForm.jsx';

const WAITING_FOR = {
  TRIAGED: 'Waiting for the assignee, or an admin, to start work.',
  IN_PROGRESS: 'The assignee, or an admin, can mark this as resolved.',
  RESOLVED: 'Waiting for the reporter, or an admin, to close or reopen it.',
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
            className={`mt-2 block text-caption sm:text-small ${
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
  const moves = availableMoves(issue, project, me);

  const move = (status, reason) =>
    transition.mutate(
      { status, ...(reason && { reason }) },
      { onSuccess: () => setAsking(null) },
    );

  return (
    <section aria-label="Status" className="space-y-5">
      <Steps status={issue.status} />
      {asking ? (
        <ReasonForm
          move={asking}
          isPending={transition.isPending}
          onSubmit={(reason) => move(asking.status, reason)}
          onCancel={() => setAsking(null)}
        />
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
            <p className="text-small text-muted">{WAITING_FOR[issue.status]}</p>
          )}
        </div>
      )}
      <ErrorMessage error={transition.error} />
    </section>
  );
}
