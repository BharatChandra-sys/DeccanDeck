import { useState } from 'react';
import {
  Avatar,
  Button,
  ConfirmButton,
  ErrorMessage,
  Field,
  QueryState,
  TimeAgo,
} from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { canActAs } from '../projects/roles.js';
import { actorName, describeActivity } from './describeActivity.js';
import { useCommentAction, useIssueFeed, useRevisions } from './issueQueries.js';

const linkClass =
  'min-h-8 text-small font-medium text-muted underline hover:text-ink disabled:opacity-60';

function MoreButton({ query, children }) {
  if (!query.hasNextPage) return null;
  return (
    <Button
      variant="secondary"
      disabled={query.isFetchingNextPage}
      onClick={() => query.fetchNextPage()}
    >
      {children}
    </Button>
  );
}

function EditComment({ issue, comment, onDone }) {
  const update = useCommentAction(
    issue,
    (content) => api.patch(`/issues/${issue.id}/comments/${comment.id}`, { content }),
    'Comment saved',
  );
  const save = (event) => {
    event.preventDefault();
    update.mutate(new FormData(event.currentTarget).get('content'), { onSuccess: onDone });
  };
  return (
    <form onSubmit={save} className="mt-2 space-y-3">
      <Field
        label="Edit your comment"
        name="content"
        as="textarea"
        rows={3}
        required
        maxLength={2000}
        defaultValue={comment.content}
        autoFocus
      />
      <ErrorMessage error={update.error} />
      <div className="flex gap-3">
        <Button type="submit" disabled={update.isPending}>
          Save
        </Button>
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function Revisions({ issue, comment }) {
  const revisions = useRevisions(issue.id, comment.id);
  return (
    <div className="mt-3 rounded-md border border-line bg-canvas p-4">
      <h4 className="text-small font-medium">Earlier versions</h4>
      <QueryState query={revisions}>
        {([, ...earlier]) =>
          earlier.length === 0 ? (
            <p className="mt-2 text-small text-muted">
              This comment was edited before earlier versions were kept.
            </p>
          ) : (
            <ol className="mt-3 space-y-4">
              {earlier.map(({ content, writtenAt }) => (
                <li key={writtenAt} className="text-small">
                  <span className="text-muted">
                    <TimeAgo value={writtenAt} />
                  </span>
                  <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{content}</p>
                </li>
              ))}
            </ol>
          )
        }
      </QueryState>
    </div>
  );
}

function CommentItem({ issue, comment, canEdit, canDelete }) {
  const [isEditing, setIsEditing] = useState(false);
  const [showsRevisions, setShowsRevisions] = useState(false);
  const remove = useCommentAction(
    issue,
    () => api.delete(`/issues/${issue.id}/comments/${comment.id}`),
    'Comment deleted',
  );
  return (
    <li className="flex gap-3">
      <Avatar name={comment.author.name} />
      <div className="min-w-0 flex-1 pt-1">
        <p className="text-small">
          <span className="font-medium">{comment.author.name}</span>{' '}
          <span className="text-muted">
            <TimeAgo value={comment.createdAt} />
          </span>
          {comment.editedAt && (
            <button
              type="button"
              aria-expanded={showsRevisions}
              title="Show earlier versions"
              onClick={() => setShowsRevisions(!showsRevisions)}
              className={`${linkClass} ml-3`}
            >
              Edited
            </button>
          )}
        </p>
        {isEditing ? (
          <EditComment issue={issue} comment={comment} onDone={() => setIsEditing(false)} />
        ) : (
          <>
            <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{comment.content}</p>
            {(canEdit || canDelete) && (
              <div className="mt-1 flex gap-4">
                {canEdit && (
                  <button type="button" onClick={() => setIsEditing(true)} className={linkClass}>
                    Edit comment
                  </button>
                )}
                {canDelete && (
                  <ConfirmButton
                    className={linkClass}
                    disabled={remove.isPending}
                    title="Delete this comment?"
                    message="It is removed for everyone and cannot be brought back. The history will show who deleted it and whose comment it was, but not the text."
                    confirmLabel="Yes, delete it"
                    onConfirm={() => remove.mutate()}
                  >
                    Delete comment
                  </ConfirmButton>
                )}
              </div>
            )}
            <ErrorMessage error={remove.error} />
            {showsRevisions && <Revisions issue={issue} comment={comment} />}
          </>
        )}
      </div>
    </li>
  );
}

export function Comments({ issue, project, me, readOnly }) {
  const comments = useIssueFeed('comments', issue.id);
  const addComment = useCommentAction(
    issue,
    (content) => api.post(`/issues/${issue.id}/comments`, { content }),
    'Comment posted',
  );

  const submit = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    addComment.mutate(new FormData(form).get('content'), { onSuccess: () => form.reset() });
  };

  return (
    <section>
      <h3 className="text-card">Comments</h3>
      <QueryState query={comments}>
        {({ pages }) => {
          const items = pages.flatMap((page) => page.comments);
          return (
            <div className="mt-4 space-y-6">
              {items.length === 0 && (
                <p className="text-small text-muted">
                  No comments yet.
                  {!readOnly && ' Add what you have tried, or ask the reporter for more details.'}
                </p>
              )}
              <ul className="space-y-6">
                {items.map((comment) => (
                  <CommentItem
                    key={comment.id}
                    issue={issue}
                    comment={comment}
                    canEdit={!readOnly && comment.author.id === me.id}
                    canDelete={
                      !readOnly && (comment.author.id === me.id || canActAs(project, 'admin'))
                    }
                  />
                ))}
              </ul>
              <MoreButton query={comments}>Show later comments</MoreButton>
            </div>
          );
        }}
      </QueryState>
      {!readOnly && (
        <form onSubmit={submit} className="mt-8 space-y-4">
          <Field label="Add a comment" name="content" as="textarea" rows={3} required maxLength={2000} />
          <ErrorMessage error={addComment.error} />
          <Button type="submit" variant="secondary" disabled={addComment.isPending}>
            Post comment
          </Button>
        </form>
      )}
    </section>
  );
}

export function Activity({ issue }) {
  const activity = useIssueFeed('activity', issue.id);
  return (
    <section>
      <h3 className="text-card">History</h3>
      <QueryState query={activity}>
        {({ pages }) => (
          <div className="mt-4 space-y-5">
            <ol className="space-y-4 border-l border-line pl-4">
              {pages
                .flatMap((page) => page.activity)
                .map((log) => (
                  <li key={log.id} className="text-small">
                    <p className="wrap-anywhere">
                      <span className="font-medium">{actorName(log)}</span>{' '}
                      {describeActivity(log)}
                    </p>
                    {log.changes?.reason && (
                      <p className="mt-1 whitespace-pre-wrap wrap-anywhere text-muted">
                        {log.changes.reason}
                      </p>
                    )}
                    <span className="text-muted">
                      <TimeAgo value={log.createdAt} />
                    </span>
                  </li>
                ))}
            </ol>
            <MoreButton query={activity}>Show earlier changes</MoreButton>
          </div>
        )}
      </QueryState>
    </section>
  );
}
