import { useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import { Icon } from '../../components/Icon.jsx';
import {
  Button,
  cardClass,
  ConfirmButton,
  ErrorMessage,
  Field,
  fieldError,
  Pagination,
  QueryState,
  TimeAgo,
} from '../../components/ui.jsx';
import { notify } from '../../services/notifications.js';
import { assignableMembers, canActAs } from '../projects/roles.js';
import { LEVELS, options } from '../issues/issueLabels.jsx';
import {
  useGithubConnection,
  useGithubRepos,
  useGithubSearch,
  useGithubUpdates,
  useImportIssues,
  useStopFollowing,
} from './githubQueries.js';

function ResultRow({ item, repo, projectId, isChosen, onToggle }) {
  const details = (
    <span className="min-w-0 flex-1">
      <span className="text-small font-medium wrap-anywhere">{item.title}</span>
      <span className="mt-0.5 block text-small text-muted wrap-anywhere">
        #{item.number} by {item.author ?? 'a deleted user'}, <TimeAgo value={item.createdAt} />
        {item.comments > 0 && `, ${item.comments} ${item.comments === 1 ? 'comment' : 'comments'}`}
        {item.labels.length > 0 && `. ${item.labels.join(', ')}`}
      </span>
    </span>
  );
  return (
    <li className="flex items-start gap-3 px-4 py-3 hover:bg-raised sm:px-5">
      {item.issueId ? (
        <>
          <Icon name="check" className="mt-0.5 size-5 text-accent" />
          {details}
          <Link
            to={`/projects/${projectId}/issues/${item.issueId}`}
            className="shrink-0 text-small font-medium text-accent underline"
          >
            Already added
          </Link>
        </>
      ) : (
        <>
          <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={isChosen}
              onChange={onToggle}
              className="mt-0.5 size-5 shrink-0 accent-accent"
            />
            {details}
          </label>
          <a
            href={`https://github.com/${repo}/issues/${item.number}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`Read #${item.number} on GitHub (opens in a new tab)`}
            className="inline-flex min-h-6 shrink-0 items-center text-small font-medium text-muted underline hover:text-ink"
          >
            Read
          </a>
        </>
      )}
    </li>
  );
}

function Results({ project, search, setSearch }) {
  const results = useGithubSearch(project.id, search);
  const importIssues = useImportIssues(project.id);
  const [chosen, setChosen] = useState([]);

  const changePage = (page) => {
    setChosen([]);
    importIssues.reset();
    setSearch({ ...search, page });
  };

  return (
    <QueryState query={results}>
      {({ repo, isPrivate, issues, pagination }) => {
        if (issues.length === 0) {
          return (
            <p className={`${cardClass} px-5 py-8 text-small text-muted`}>
              {repo} has no open issues{search.search && ' with those words'}.
            </p>
          );
        }
        const available = issues.filter((item) => !item.issueId).map((item) => item.number);
        const allChosen = available.length > 0 && chosen.length === available.length;
        const toggle = (number) =>
          setChosen(
            chosen.includes(number)
              ? chosen.filter((other) => other !== number)
              : [...chosen, number],
          );
        const submit = (event) => {
          event.preventDefault();
          const { assignee, ...levels } = Object.fromEntries(new FormData(event.currentTarget));
          importIssues.mutate(
            { ...search, repo, ...levels, assignee: assignee || null, numbers: chosen },
            { onSuccess: () => setChosen([]) },
          );
        };
        return (
          <div
            className={`space-y-4 ${results.isPlaceholderData ? 'pointer-events-none opacity-60' : ''}`}
          >
            {isPrivate && (
              <p className="flex gap-3 rounded-md bg-raised px-4 py-3 text-small">
                <Icon name="alert" className="size-5 text-warn" />
                <span>
                  <span className="font-medium">This repository is private.</span> Everyone in{' '}
                  {project.name} will be able to read the issues you import.
                </span>
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 text-small">
              <p role="status" className="text-muted">
                {pagination.total.toLocaleString()} open in {repo}
              </p>
              {available.length > 0 && (
                <button
                  type="button"
                  onClick={() => setChosen(allChosen ? [] : available)}
                  className="min-h-8 font-medium text-accent underline"
                >
                  {allChosen ? 'Clear selection' : `Select all ${available.length} on this page`}
                </button>
              )}
            </div>
            <ul className={`${cardClass} divide-y divide-line overflow-hidden`}>
              {issues.map((item) => (
                <ResultRow
                  key={item.number}
                  item={item}
                  repo={repo}
                  projectId={project.id}
                  isChosen={chosen.includes(item.number)}
                  onToggle={() => toggle(item.number)}
                />
              ))}
            </ul>
            <ErrorMessage error={importIssues.error} />
            {chosen.length > 0 && (
              <form
                onSubmit={submit}
                className={`${cardClass} sticky bottom-4 grid grid-cols-2 items-end gap-3 p-4 shadow-lg md:grid-cols-[1fr_1fr_1fr_auto]`}
              >
                <div>
                  <Field label="Assign to" name="assignee" as="select">
                    <option value="">Nobody yet</option>
                    {assignableMembers(project).map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </Field>
                </div>
                <div className="hidden md:block">
                  <Field label="Priority" name="priority" as="select" defaultValue="MEDIUM">
                    {options(LEVELS)}
                  </Field>
                </div>
                <div className="hidden md:block">
                  <Field label="Severity" name="severity" as="select" defaultValue="MEDIUM">
                    {options(LEVELS)}
                  </Field>
                </div>
                <div>
                  <Button type="submit" disabled={importIssues.isPending}>
                    Import {chosen.length} {chosen.length === 1 ? 'issue' : 'issues'}
                  </Button>
                </div>
              </form>
            )}
            <Pagination pagination={pagination} onChange={changePage} />
          </div>
        );
      }}
    </QueryState>
  );
}

function Finder({ project }) {
  const [search, setSearch] = useState(null);
  const { error, isFetching } = useGithubSearch(project.id, search);
  const repoError = fieldError(error, 'repo');
  const { data: connection } = useGithubConnection();
  const myRepos = connection?.repos ?? [];

  const submit = (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setSearch({ repo: form.repo.trim(), search: form.search.trim(), page: 1 });
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className={`${cardClass} space-y-5 p-5 sm:p-6`}>
        <div>
          <h2 className="text-section">Import issues from GitHub</h2>
          <p className="mt-1 text-small text-muted">
            Pick open issues from any public repository
            {connection?.login && ', or one of yours,'} and assign them to your team. Nothing is
            changed on GitHub.
          </p>
          {connection?.isAvailable && !connection.login && (
            <Link
              to="/account/github"
              className="mt-1 inline-flex min-h-6 items-center text-small font-medium text-accent underline"
            >
              Connect GitHub to use your private repositories
            </Link>
          )}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Repository"
            name="repo"
            placeholder="nodejs/node"
            required
            maxLength={200}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            list={myRepos.length > 0 ? 'my-github-repos' : undefined}
            hint={
              myRepos.length > 0
                ? 'Pick one of yours, or type owner/repository.'
                : 'Type owner/repository or paste its link.'
            }
            error={repoError}
          />
          <Field
            label="Words to look for (optional)"
            name="search"
            placeholder="login error"
            maxLength={100}
          />
        </div>
        <datalist id="my-github-repos">
          {myRepos.map((repo) => (
            <option key={repo.name} value={repo.name} />
          ))}
        </datalist>
        <Button type="submit" disabled={isFetching}>
          <Icon name="search" className="size-4" />
          Find issues
        </Button>
      </form>
      {search && !repoError && (
        <Results
          key={`${search.repo} ${search.search}`}
          project={project}
          search={search}
          setSearch={setSearch}
        />
      )}
    </div>
  );
}

function Following({ project, canManage }) {
  const repos = useGithubRepos(project.id);
  const updates = useGithubUpdates(project);
  const stopFollowing = useStopFollowing(project.id);

  const checkNow = async () => {
    const { data, error } = await updates.refetch();
    if (error) return;
    if (data.checked === 0) notify('Already checked in the last 10 minutes');
    else if (data.updated === 0) notify('Nothing new on GitHub');
    else notify(`${data.updated} ${data.updated === 1 ? 'issue' : 'issues'} updated`);
  };

  return (
    <section className={`${cardClass} p-5 sm:p-6`}>
      <h2 className="text-card">Following</h2>
      <QueryState query={repos}>
        {(items) =>
          items.length === 0 ? (
            <p className="mt-3 text-small text-muted">
              No repositories yet. After you import an issue, DeccanDesk keeps checking it for
              changes.
            </p>
          ) : (
            <>
              <ul className="mt-2 divide-y divide-line">
                {items.map((repo) => (
                  <li key={repo.id} className="space-y-3 py-4">
                    <div>
                      <a
                        href={`https://github.com/${repo.name}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block min-h-6 font-medium wrap-anywhere hover:underline"
                      >
                        {repo.name}
                      </a>
                      <p className="text-small text-muted">
                        {repo.isPrivate && 'Private. '}
                        Up to date as of <TimeAgo value={repo.syncedAt} />
                      </p>
                      {repo.hasLostAccess && (
                        <p className="mt-1 text-small">
                          <span className="font-medium text-warn">Lost access on GitHub.</span>{' '}
                          Someone who can read it should connect GitHub and import from it again.
                        </p>
                      )}
                    </div>
                    {canManage && (
                      <ConfirmButton
                        aria-label={`Stop following ${repo.name}`}
                        disabled={stopFollowing.isPending}
                        title={`Stop following ${repo.name}?`}
                        message="The issues you imported stay here, but changes made on GitHub will no longer reach them."
                        confirmLabel="Stop following"
                        onConfirm={() => stopFollowing.mutate(repo.id)}
                      >
                        Stop
                      </ConfirmButton>
                    )}
                  </li>
                ))}
              </ul>
              {!project.archivedAt && (
                <div className="space-y-4 border-t border-line pt-4">
                  <p className="text-small text-muted">
                    Checked every 10 minutes while someone has this project open. Text your team
                    edited is never replaced.
                  </p>
                  <ErrorMessage error={updates.error ?? stopFollowing.error} />
                  <Button variant="secondary" disabled={updates.isFetching} onClick={checkNow}>
                    Check now
                  </Button>
                </div>
              )}
            </>
          )
        }
      </QueryState>
    </section>
  );
}

export function GithubPage() {
  const { project } = useOutletContext();
  const canManage = canActAs(project, 'admin');
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      {canManage ? (
        <Finder project={project} />
      ) : (
        <p className={`${cardClass} p-5 text-small text-muted sm:p-6`}>
          {project.archivedAt
            ? 'This project is archived, so nothing more can be imported.'
            : 'Only the project owner or an admin can import issues. You can still see which repositories this project follows.'}
        </p>
      )}
      <Following project={project} canManage={canManage} />
    </div>
  );
}
