import { useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import { Avatar, cardClass, ErrorMessage, Modal, QueryState } from '../../components/ui.jsx';
import { formatDate } from '../../services/format.js';
import { canActAs } from '../projects/roles.js';
import { isOverdue, PriorityIcon, STATUSES, StatusIcon } from './issueLabels.jsx';
import { availableMoves } from './issueMoves.js';
import { useIssues, useMoveIssue } from './issueQueries.js';
import { ReasonForm } from './ReasonForm.jsx';

const COLUMN_LIMIT = 50;

function BoardCard({ issue, moves, isDragging, isBusy, onMove, onDragStart, onDragEnd }) {
  const canDrag = moves.length > 0 && !isBusy;
  return (
    <li
      draggable={canDrag}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', issue.id);
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={`${cardClass} p-3 shadow-xs ${canDrag ? 'cursor-grab' : ''} ${isDragging ? 'opacity-50' : ''}`}
    >
      <Link
        to={`/projects/${issue.projectId}/issues/${issue.id}`}
        draggable={false}
        className="text-sm font-medium wrap-anywhere hover:underline"
      >
        {issue.title}
      </Link>
      {issue.github && (
        <p className="mt-1 text-xs text-muted wrap-anywhere">
          {issue.github.repo} #{issue.github.number}
          {issue.github.state === 'closed' && (
            <span className="font-medium text-warn">. Closed on GitHub</span>
          )}
        </p>
      )}
      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted">
        <span className="flex min-w-0 items-center gap-2">
          <PriorityIcon value={issue.priority} />
          {issue.dueDate && (
            <span className={isOverdue(issue) ? 'font-medium text-danger' : ''}>
              {isOverdue(issue) ? 'Overdue' : `Due ${formatDate(issue.dueDate)}`}
            </span>
          )}
        </span>
        {issue.assignee ? (
          <span title={issue.assignee.name}>
            <span className="sr-only">Assigned to {issue.assignee.name}</span>
            <Avatar name={issue.assignee.name} />
          </span>
        ) : (
          <span className="leading-7">Unassigned</span>
        )}
      </div>
      {moves.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
          {moves.map((move) => (
            <button
              key={move.status}
              type="button"
              disabled={isBusy}
              aria-label={`${move.label}: ${issue.title}`}
              onClick={() => onMove(move)}
              className="min-h-8 rounded-md bg-raised px-2.5 text-xs font-medium hover:bg-accent-soft disabled:opacity-50"
            >
              {move.label}
            </button>
          ))}
        </div>
      )}
    </li>
  );
}

function Column({ status, project, me, dragged, setDragged, isBusy, onMove }) {
  const [isOver, setIsOver] = useState(false);
  const query = useIssues(
    project.id,
    `status=${status}&sort=-priority&limit=${COLUMN_LIMIT}`,
  );
  const drop = dragged?.moves.find((move) => move.status === status);

  return (
    <section
      aria-label={STATUSES[status]}
      onDragOver={(event) => {
        if (!drop) return;
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOver(false);
      }}
      onDrop={(event) => {
        if (!drop) return;
        event.preventDefault();
        setIsOver(false);
        onMove(dragged.issue, drop);
      }}
      className={`flex w-72 shrink-0 snap-start flex-col rounded-lg border-2 bg-raised p-2 xl:w-auto xl:min-w-0 xl:shrink ${
        drop ? 'border-dashed border-accent' : 'border-transparent'
      } ${isOver ? 'bg-accent-soft' : ''}`}
    >
      <h3 className="flex items-center gap-2 px-1 py-2 text-sm font-semibold">
        <StatusIcon status={status} />
        {STATUSES[status]}
        <span className="ml-auto font-normal tabular-nums text-muted">
          {query.data?.pagination.total}
        </span>
      </h3>
      <QueryState query={query}>
        {({ issues, pagination }) => (
          <>
            <ul className="space-y-2">
              {issues.map((issue) => {
                const moves = availableMoves(issue, project, me);
                return (
                  <BoardCard
                    key={issue.id}
                    issue={issue}
                    moves={moves}
                    isDragging={dragged?.issue.id === issue.id}
                    isBusy={isBusy}
                    onMove={(move) => onMove(issue, move)}
                    onDragStart={() => setDragged({ issue, moves })}
                    onDragEnd={() => setDragged(null)}
                  />
                );
              })}
            </ul>
            {issues.length === 0 && <p className="px-1 py-4 text-sm text-muted">No issues</p>}
            {pagination.total > COLUMN_LIMIT && (
              <Link
                to={`/projects/${project.id}/issues?state=all&status=${status}`}
                className="block px-1 py-3 text-sm font-medium text-accent underline"
              >
                See all {pagination.total}
              </Link>
            )}
          </>
        )}
      </QueryState>
    </section>
  );
}

export function BoardPage() {
  const { me, project } = useOutletContext();
  const [dragged, setDragged] = useState(null);
  const [asking, setAsking] = useState(null);
  const moveIssue = useMoveIssue(project.id);

  const send = (issue, move, reason) =>
    moveIssue.mutate({ issue, status: move.status, reason }, { onSettled: () => setAsking(null) });

  const startMove = (issue, move) => {
    setDragged(null);
    if (move.ask) setAsking({ issue, move });
    else send(issue, move);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        {canActAs(project, 'member')
          ? 'Drag a card to its next step, or use the buttons on it. You can only make moves your role allows.'
          : 'You can look at the board, but not move issues on it.'}
      </p>
      <ErrorMessage error={moveIssue.error} />
      <div className="relative -mx-5 flex snap-x scroll-px-5 items-start gap-3 overflow-x-auto px-5 pb-4 xl:mx-0 xl:grid xl:grid-cols-5 xl:overflow-visible xl:px-0">
        {Object.keys(STATUSES).map((status) => (
          <Column
            key={status}
            status={status}
            project={project}
            me={me}
            dragged={dragged}
            setDragged={setDragged}
            isBusy={moveIssue.isPending}
            onMove={startMove}
          />
        ))}
      </div>
      {asking && (
        <Modal title={asking.issue.title} onClose={() => setAsking(null)}>
          <ReasonForm
            move={asking.move}
            isPending={moveIssue.isPending}
            onSubmit={(reason) => send(asking.issue, asking.move, reason)}
            onCancel={() => setAsking(null)}
          />
        </Modal>
      )}
    </div>
  );
}
