import { Avatar, Button, ErrorMessage, Field, QueryState, TimeAgo } from '../../components/ui.jsx';
import { actorName, describeActivity } from './describeActivity.js';
import { useAddComment, useIssueFeed } from './issueQueries.js';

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

export function Comments({ issue, readOnly }) {
  const comments = useIssueFeed('comments', issue.id);
  const addComment = useAddComment(issue.id);

  const submit = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    addComment.mutate(new FormData(form).get('content'), { onSuccess: () => form.reset() });
  };

  return (
    <section>
      <h3 className="text-lg font-semibold">Comments</h3>
      <QueryState query={comments}>
        {({ pages }) => {
          const items = pages.flatMap((page) => page.comments);
          return (
            <div className="mt-4 space-y-6">
              {items.length === 0 && (
                <p className="text-sm text-muted">
                  No comments yet.
                  {!readOnly && ' Add what you have tried, or ask the reporter for more details.'}
                </p>
              )}
              <ul className="space-y-6">
                {items.map((comment) => (
                  <li key={comment.id} className="flex gap-3">
                    <Avatar name={comment.author.name} />
                    <div className="min-w-0 pt-1">
                      <p className="text-sm">
                        <span className="font-medium">{comment.author.name}</span>{' '}
                        <span className="text-muted">
                          <TimeAgo value={comment.createdAt} />
                        </span>
                      </p>
                      <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{comment.content}</p>
                    </div>
                  </li>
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
      <h3 className="text-lg font-semibold">History</h3>
      <QueryState query={activity}>
        {({ pages }) => (
          <div className="mt-4 space-y-5">
            <ol className="space-y-4 border-l border-line pl-4">
              {pages
                .flatMap((page) => page.activity)
                .map((log) => (
                  <li key={log.id} className="text-sm">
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
