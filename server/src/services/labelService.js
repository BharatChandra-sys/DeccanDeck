import { Issue } from '../models/Issue.js';
import { MAX_LABELS } from '../models/Project.js';
import { AppError } from '../utils/AppError.js';
import { getProjectDetails, saveProject } from './projectService.js';

const sameName = (a, b) => a.toLowerCase() === b.toLowerCase();

function assertNameIsFree(project, name, exceptId) {
  if (project.labels.some((label) => label.id !== exceptId && sameName(label.name, name))) {
    throw new AppError(409, 'LABEL_EXISTS', 'This project already has a label with that name.');
  }
}

function findLabel(project, labelId) {
  const label = project.labels.id(labelId);
  if (!label) throw new AppError(404, 'LABEL_NOT_FOUND', 'This label no longer exists.');
  return label;
}

export async function addLabel(context, { name, color }) {
  const { project, userId } = context;
  assertNameIsFree(project, name);
  if (project.labels.length >= MAX_LABELS) {
    throw new AppError(409, 'LABEL_LIMIT_REACHED', `A project can have ${MAX_LABELS} labels.`);
  }
  project.labels.push({ name, color });
  await saveProject(context, 'PROJECT_LABEL_ADDED', { name });
  return getProjectDetails(project, userId);
}

export async function updateLabel(context, labelId, input) {
  const { project, userId } = context;
  const label = findLabel(project, labelId);
  if (input.name) assertNameIsFree(project, input.name, label.id);
  const from = label.name;
  label.set(input);
  if (project.isModified('labels')) {
    await saveProject(context, 'PROJECT_LABEL_CHANGED', { from, to: label.name });
  }
  return getProjectDetails(project, userId);
}

export async function removeLabel(context, labelId) {
  const { project, userId } = context;
  const { _id, name } = findLabel(project, labelId);
  project.labels.pull(_id);
  await saveProject(context, 'PROJECT_LABEL_REMOVED', { name }, (session) =>
    Issue.updateMany({ project: project._id, labels: _id }, { $pull: { labels: _id } }, { session }),
  );
  return getProjectDetails(project, userId);
}
