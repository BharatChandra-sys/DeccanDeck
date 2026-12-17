import { Avatar, Button, ErrorMessage, Field, QueryState, TimeAgo } from '../../components/ui.jsx';
import { formatDate } from '../../services/format.js';
import { LEVELS, STATUSES } from './issueLabels.jsx';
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

const person = (value) => value?.name ?? 'nobody';
const date = (value) => (value ? formatDate(value) : 'none');
const between = (text) => ({ from, to }) => `${text} from ${LEVELS[from]} to ${LEVELS[to]}`;

const FIELD_NAMES = { title: 'title', description: 'details' };
const fieldNames = (fields) => fields.map((field) => FIELD_NAMES[field]).join(' and ');
const actorName = (actor, action) =>
  actor?.name ?? (action.startsWith('GITHUB_') ? 'GitHub' : 'Someone');

const DESCRIBE = {
  ISSUE_CREATED: () => 'reported this issue',
  TITLE_CHANGED: ({ from, to }) => `renamed it from "${from}" to "${to}"`,
  DESCRIPTION_CHANGED: () => 'edited the details',
  SEVERITY_CHANGED: between('changed severity'),
  PRIORITY_CHANGED: between('changed priority'),
  ASSIGNEE_CHANGED: ({ from, to }) =>
    to ? `assigned it to ${person(to)}` : `unassigned ${person(from)}`,
  DUE_DATE_CHANGED: ({ from, to }) => `changed the due date from ${date(from)} to ${date(to)}`,
  STATUS_CHANGED: ({ from, to }) => `moved it from ${STATUSES[from]} to ${STATUSES[to]}`,
  ISSUE_REOPENED: () => 'reopened it',
  ISSUE_ARCHIVED: () => 'archived it',
  ISSUE_IMPORTED: ({ repo, number }) => `imported this from ${repo} #${number}`,
  GITHUB_UPDATED: ({ applied, kept }) =>
    [
      applied.length > 0 && `updated the ${fieldNames(applied)}`,
      kept.length > 0 && `has a new ${fieldNames(kept)}, but your edited version was kept`,
    ]
      .filter(Boolean)
      .join(', and '),
  GITHUB_CLOSED: () => 'shows this issue as closed',
  GITHUB_REOPENED: () => 'shows this issue as open again',
};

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
                .map(({ id, action, actor, changes, createdAt }) => (
                  <li key={id} className="text-sm">
                    <p className="wrap-anywhere">
                      <span className="font-medium">{actorName(actor, action)}</span>{' '}
                      {DESCRIBE[action]?.(changes) ?? 'made a change'}
                    </p>
                    {changes?.reason && (
                      <p className="mt-1 whitespace-pre-wrap wrap-anywhere text-muted">
                        {changes.reason}
                      </p>
                    )}
                    <span className="text-muted">
                      <TimeAgo value={createdAt} />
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
