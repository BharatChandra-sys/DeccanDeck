import { useState } from 'react';
import { Navigate, Outlet, useOutletContext } from 'react-router';
import { TabLinks } from '../../components/TabLinks.jsx';
import {
  Button,
  cardClass,
  ConfirmButton,
  ErrorMessage,
  Field,
  fieldError,
} from '../../components/ui.jsx';
import { api } from '../../services/api.js';
import { LABEL_COLORS, LabelChip } from '../issues/LabelChip.jsx';
import { useProjectAction } from './projectQueries.js';
import { canActAs } from './roles.js';

export function SettingsLayout() {
  const context = useOutletContext();
  const path = `/projects/${context.project.id}/settings`;
  const links = [
    { to: path, label: 'Details', end: true },
    { to: `${path}/labels`, label: 'Labels' },
    ...(context.project.role === 'owner' ? [{ to: `${path}/archive`, label: 'Archive' }] : []),
  ];
  return (
    <div className="max-w-3xl">
      <h2 className="text-section">Settings</h2>
      <TabLinks label="Settings" links={links} className="mb-6" />
      <Outlet context={context} />
    </div>
  );
}

export function DetailsPage() {
  const { project } = useOutletContext();
  const update = useProjectAction(
    project.id,
    (changes) => api.patch(`/projects/${project.id}`, changes),
    'Changes saved',
  );
  if (!canActAs(project, 'admin')) {
    return (
      <section className={`${cardClass} space-y-2 p-5 sm:p-6`}>
        <h3 className="text-card wrap-anywhere">{project.name}</h3>
        <p className="wrap-anywhere">{project.description || 'No description.'}</p>
        <p className="pt-2 text-small text-muted">
          {project.archivedAt
            ? 'An archived project cannot be edited.'
            : 'Only the project owner or an admin can edit this.'}
        </p>
      </section>
    );
  }
  const save = (event) => {
    event.preventDefault();
    update.mutate(Object.fromEntries(new FormData(event.currentTarget)));
  };
  return (
    <form onSubmit={save} className={`${cardClass} space-y-5 p-5 sm:p-6`}>
      <Field
        label="Name"
        name="name"
        defaultValue={project.name}
        required
        minLength={3}
        maxLength={100}
        error={fieldError(update.error, 'name')}
      />
      <Field
        label="Description"
        name="description"
        as="textarea"
        rows={5}
        maxLength={1000}
        defaultValue={project.description}
        error={fieldError(update.error, 'description')}
      />
      <ErrorMessage error={update.error} />
      <Button type="submit" disabled={update.isPending}>
        Save changes
      </Button>
    </form>
  );
}

function LabelForm({ label, action, submitText, onDone }) {
  const save = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    action.mutate(
      { id: label?.id, ...Object.fromEntries(new FormData(form)) },
      { onSuccess: () => (onDone ? onDone() : form.reset()) },
    );
  };
  return (
    <form onSubmit={save} className="space-y-5">
      <div className="grid items-start gap-5 sm:grid-cols-[minmax(0,1fr)_10rem]">
        <Field
          label="Name"
          name="name"
          defaultValue={label?.name}
          placeholder="mobile"
          required
          maxLength={30}
          error={fieldError(action.error, 'name')}
        />
        <Field label="Colour" name="color" as="select" defaultValue={label?.color ?? 'blue'}>
          {Object.entries(LABEL_COLORS).map(([value, { name }]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </Field>
      </div>
      <ErrorMessage error={action.error} />
      <div className="flex gap-3">
        <Button type="submit" disabled={action.isPending}>
          {submitText}
        </Button>
        {onDone && (
          <Button variant="secondary" onClick={onDone}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

export function LabelsPage() {
  const { project } = useOutletContext();
  const [editing, setEditing] = useState(null);
  const path = `/projects/${project.id}/labels`;
  const add = useProjectAction(
    project.id,
    ({ name, color }) => api.post(path, { name, color }),
    'Label added',
  );
  const update = useProjectAction(
    project.id,
    ({ id, name, color }) => api.patch(`${path}/${id}`, { name, color }),
    'Label saved',
  );
  const remove = useProjectAction(project.id, (id) => api.delete(`${path}/${id}`), 'Label deleted');
  const canManage = canActAs(project, 'admin');
  const edit = (id) => {
    update.reset();
    setEditing(id);
  };

  return (
    <div className="space-y-6">
      <p className="text-small text-muted">
        Labels group issues by topic, such as mobile, payments or security. An issue can have
        several, and you can filter the issue list by them.
      </p>
      {canManage && (
        <section className={`${cardClass} p-5 sm:p-6`}>
          <h3 className="mb-4 text-card">New label</h3>
          <LabelForm action={add} submitText="Add label" />
        </section>
      )}
      <section aria-label="Labels" className={`${cardClass} px-5 sm:px-6`}>
        {project.labels.length === 0 ? (
          <p className="py-8 text-small text-muted">
            No labels yet.{!canManage && ' The owner or an admin can add them.'}
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {project.labels.map((label) => (
              <li key={label.id} className="py-3">
                {editing === label.id ? (
                  <LabelForm
                    label={label}
                    action={update}
                    submitText="Save label"
                    onDone={() => edit(null)}
                  />
                ) : (
                  <div className="flex min-h-10 flex-wrap items-center justify-between gap-3">
                    <LabelChip label={label} />
                    {canManage && (
                      <div className="flex gap-3">
                        <Button
                          variant="secondary"
                          aria-label={`Edit ${label.name}`}
                          onClick={() => edit(label.id)}
                        >
                          Edit
                        </Button>
                        <ConfirmButton
                          aria-label={`Delete ${label.name}`}
                          disabled={remove.isPending}
                          title={`Delete the label ${label.name}?`}
                          message="It will be taken off every issue that has it. The issues themselves stay."
                          confirmLabel="Delete label"
                          onConfirm={() => remove.mutate(label.id)}
                        >
                          Delete
                        </ConfirmButton>
                      </div>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <ErrorMessage error={remove.error} />
    </div>
  );
}

export function ArchivePage() {
  const { project } = useOutletContext();
  const path = `/projects/${project.id}`;
  const archive = useProjectAction(project.id, () => api.post(`${path}/archive`), 'Project archived');
  const restore = useProjectAction(project.id, () => api.post(`${path}/restore`), 'Project restored');

  if (project.role !== 'owner') return <Navigate to={`${path}/settings`} replace />;
  return (
    <section className={`${cardClass} space-y-4 p-5 sm:p-6`}>
      <h3 className="text-card">
        {project.archivedAt ? 'This project is archived' : 'Archive this project'}
      </h3>
      <p className="text-small text-muted">
        {project.archivedAt
          ? 'Everyone can read it, but nobody can change it. Restoring brings it back with its members and issues as they were.'
          : 'Use this when the work is finished. Everyone can still read the project, but nobody can change it. You can restore it later.'}
      </p>
      <ErrorMessage error={archive.error ?? restore.error} />
      {project.archivedAt ? (
        <Button disabled={restore.isPending} onClick={() => restore.mutate()}>
          Restore project
        </Button>
      ) : (
        <ConfirmButton
          disabled={archive.isPending}
          title={`Archive ${project.name}?`}
          message="Nobody will be able to change it until you restore it."
          confirmLabel="Yes, archive it"
          onConfirm={() => archive.mutate()}
        >
          Archive project
        </ConfirmButton>
      )}
    </section>
  );
}
