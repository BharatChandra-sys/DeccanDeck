import { useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router';
import { Icon } from '../../components/Icon.jsx';
import {
  Avatar,
  Button,
  cardClass,
  ConfirmButton,
  ErrorMessage,
  Field,
  fieldError,
  QueryState,
  TimeAgo,
} from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { formatDate } from '../../services/format.js';
import { assignableMembers, canActAs } from '../projects/roles.js';
import { Activity, Comments } from './IssueFeeds.jsx';
import { IssueLabels, LabelPicker } from './LabelChip.jsx';
import { useTitle } from '../../services/useTitle.js';
import { IssueDescription } from './IssueDescription.jsx';
import { isOverdue, LEVELS, options, PriorityIcon, StatusBadge } from './issueLabels.jsx';
import { useIssue, useIssueAction } from './issueQueries.js';
import { IssueWorkflow } from './IssueWorkflow.jsx';

const useUpdateIssue = (issue) =>
  useIssueAction(issue, (changes) => api.patch(`/issues/${issue.id}`, changes), 'Changes saved');

function GithubSource({ issue }) {
  const { repo, number, author, state, url } = issue.github;
  return (
    <div className="mt-4 space-y-2 rounded-md bg-raised px-4 py-3 text-small">
      <p className="wrap-anywhere">
        Imported from{' '}
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-medium text-accent underline"
        >
          {repo} #{number}
          <Icon name="external" className="size-4" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
        {author && `, reported there by ${author}`}
      </p>
      {state === 'closed' && (
        <p className="font-medium text-warn">
          This was closed on GitHub. Check whether your team still needs to work on it.
        </p>
      )}
    </div>
  );
}

function EditText({ issue, onDone }) {
  const update = useUpdateIssue(issue);
  const save = (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const changes = Object.entries(form).filter(([key, value]) => value.trim() !== issue[key]);
    if (changes.length === 0) onDone();
    else update.mutate(Object.fromEntries(changes), { onSuccess: onDone });
  };
  return (
    <form onSubmit={save} className="space-y-5">
      <Field
        label="Title"
        name="title"
        defaultValue={issue.title}
        required
        minLength={3}
        maxLength={120}
        error={fieldError(update.error, 'title')}
      />
      <Field
        label="Details"
        name="description"
        as="textarea"
        rows={8}
        maxLength={5000}
        defaultValue={issue.description}
        error={fieldError(update.error, 'description')}
      />
      <ErrorMessage error={update.error} />
      <div className="flex gap-3">
        <Button type="submit" disabled={update.isPending}>
          Save changes
        </Button>
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function Properties({ issue, project, canEdit, canArchive }) {
  const update = useUpdateIssue(issue);
  const archive = useIssueAction(
    issue,
    (input) => api.post(`/issues/${issue.id}/archive`, input),
    'Issue archived',
  );
  const toggleLabel = (id) => {
    const known = issue.labels.filter((other) => project.labels.some((label) => label.id === other));
    update.mutate({
      labels: known.includes(id) ? known.filter((other) => other !== id) : [...known, id],
    });
  };
  const isBusy = update.isPending || archive.isPending;
  const isFormerMember =
    issue.assignee && !project.members.some((member) => member.id === issue.assignee.id);

  const select = (field) => ({
    as: 'select',
    value: issue[field],
    disabled: !canEdit || isBusy,
    onChange: (event) => update.mutate({ [field]: event.target.value }),
  });

  const saveDueDate = (event) => {
    event.preventDefault();
    update.mutate({ dueDate: new FormData(event.currentTarget).get('dueDate') || null });
  };

  return (
    <section aria-label="Properties" className={`${cardClass} space-y-5 p-5`}>
      <Field
        label="Assignee"
        as="select"
        value={issue.assignee?.id ?? ''}
        disabled={!canEdit || isBusy}
        onChange={(event) => update.mutate({ assignee: event.target.value || null })}
      >
        <option value="">Unassigned</option>
        {isFormerMember && <option value={issue.assignee.id}>{issue.assignee.name}</option>}
        {assignableMembers(project).map((member) => (
          <option key={member.id} value={member.id}>
            {member.name}
          </option>
        ))}
      </Field>
      <Field label="Priority" {...select('priority')}>
        {options(LEVELS)}
      </Field>
      <Field label="Severity" {...select('severity')}>
        {options(LEVELS)}
      </Field>
      <form key={issue.dueDate} onSubmit={saveDueDate} className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Field
            label="Due date"
            name="dueDate"
            type="date"
            defaultValue={issue.dueDate ?? ''}
            disabled={!canEdit || isBusy}
          />
        </div>
        {canEdit && (
          <Button type="submit" variant="secondary" aria-label="Save due date" disabled={isBusy}>
            Save
          </Button>
        )}
      </form>
      {canEdit && (project.labels.length > 0 || canActAs(project, 'admin')) && (
        <fieldset>
          <legend className="mb-2 text-small font-medium">Labels</legend>
          {project.labels.length > 0 ? (
            <LabelPicker
              labels={project.labels}
              value={issue.labels}
              onToggle={toggleLabel}
              disabled={isBusy}
            />
          ) : (
            <Link
              to={`/projects/${project.id}/settings/labels`}
              className="inline-flex min-h-6 items-center text-small text-accent underline"
            >
              Create labels for this project
            </Link>
          )}
        </fieldset>
      )}
      <ErrorMessage error={update.error ?? archive.error} />
      {canArchive && (
        <ConfirmButton
          disabled={isBusy}
          title="Archive this issue?"
          message="It will leave the issue list, and nobody can change it until an admin restores it."
          confirmLabel="Yes, archive it"
          onConfirm={() => archive.mutate({})}
        >
          Archive issue
        </ConfirmButton>
      )}
    </section>
  );
}

function ArchivedNote({ issue, project }) {
  const restore = useIssueAction(
    issue,
    (input) => api.post(`/issues/${issue.id}/restore`, input),
    'Issue restored',
  );
  return (
    <div className="mt-4 space-y-3 rounded-md bg-raised px-4 py-3 text-small">
      <p>This issue is archived. You can read it, not change it.</p>
      <ErrorMessage error={restore.error} />
      {canActAs(project, 'admin') && (
        <Button variant="secondary" disabled={restore.isPending} onClick={() => restore.mutate({})}>
          Restore issue
        </Button>
      )}
    </div>
  );
}

function IssueDetails({ issue, project, me }) {
  useTitle(issue.title);
  const [isEditing, setIsEditing] = useState(false);
  const readOnly = !canActAs(project, 'member') || Boolean(issue.archivedAt);
  const canEdit = !readOnly && issue.status !== 'CLOSED';

  return (
    <article className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
        <div className={`${cardClass} space-y-6 p-5 sm:p-6`}>
          {isEditing && canEdit ? (
            <EditText issue={issue} onDone={() => setIsEditing(false)} />
          ) : (
            <div>
              <div className="flex items-start justify-between gap-4">
                <h2 className="text-section wrap-anywhere">{issue.title}</h2>
                {canEdit && (
                  <Button variant="secondary" onClick={() => setIsEditing(true)}>
                    Edit
                  </Button>
                )}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-small text-muted">
                <StatusBadge status={issue.status} />
                <span className="flex items-center gap-2">
                  <PriorityIcon value={issue.priority} />
                  {LEVELS[issue.priority]}
                </span>
                <span className="flex items-center gap-2">
                  {issue.assignee && <Avatar name={issue.assignee.name} />}
                  {issue.assignee?.name ?? 'Unassigned'}
                </span>
                {isOverdue(issue) && (
                  <span className="font-medium text-danger">
                    Overdue, was due {formatDate(issue.dueDate)}
                  </span>
                )}
              </div>
              <p className="mt-3 text-small text-muted">
                {issue.github ? 'Added' : 'Reported'} by {issue.reporter?.name}, <TimeAgo value={issue.createdAt} />
              </p>
              {issue.github && <GithubSource issue={issue} />}
              <IssueLabels issue={issue} labels={project.labels} className="mt-3" />
              {issue.archivedAt && <ArchivedNote issue={issue} project={project} />}
            </div>
          )}
          <IssueWorkflow issue={issue} project={project} me={me} readOnly={readOnly} />
          {!isEditing && (
            <section aria-label="Details" className="border-t border-line pt-6">
              <IssueDescription text={issue.description} />
            </section>
          )}
        </div>
        <div className={`${cardClass} p-5 sm:p-6`}>
          <Comments issue={issue} project={project} me={me} readOnly={readOnly} />
        </div>
      </div>
      <aside className="space-y-6">
        <Properties
          issue={issue}
          project={project}
          canEdit={canEdit}
          canArchive={!readOnly && canActAs(project, 'admin')}
        />
        <div className={`${cardClass} p-5`}>
          <Activity issue={issue} />
        </div>
      </aside>
    </article>
  );
}

export function IssuePage() {
  const { issueId } = useParams();
  const { me, project } = useOutletContext();
  const query = useIssue(issueId);
  return (
    <>
      <p className="mb-4 text-small">
        <Link to={`/projects/${project.id}/issues`} className="inline-flex min-h-8 items-center gap-1.5 font-medium text-muted hover:text-ink">
          <Icon name="back" className="size-4" />
          Back to issues
        </Link>
      </p>
      <QueryState query={query}>
        {(issue) => <IssueDetails key={issue.id} issue={issue} project={project} me={me} />}
      </QueryState>
    </>
  );
}
