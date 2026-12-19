import mongoose from 'mongoose';
import { FINISHED_STATUSES, Issue, LEVELS } from '../models/Issue.js';
import { Project } from '../models/Project.js';
import { AppError } from '../utils/AppError.js';
import { containsText } from '../utils/containsText.js';
import { paginationResult } from '../utils/pagination.js';
import { recordActivity } from './activityService.js';
import { assertTransitionAllowed, isReopening } from './issueWorkflow.js';
import { givenRole } from './permissions.js';
import { findProjectFor, reserveAccess } from './projectAccess.js';

const PEOPLE = [
  { path: 'reporter', select: 'name' },
  { path: 'assignee', select: 'name' },
];

const FIELD_ACTIONS = {
  title: 'TITLE_CHANGED',
  description: 'DESCRIPTION_CHANGED',
  severity: 'SEVERITY_CHANGED',
  priority: 'PRIORITY_CHANGED',
  assignee: 'ASSIGNEE_CHANGED',
  dueDate: 'DUE_DATE_CHANGED',
};

const toPerson = (user) => (user ? { id: String(user._id), name: user.name } : null);

const toPublicSource = (github) =>
  github
    ? {
        repo: github.repo,
        number: github.number,
        author: github.author,
        state: github.state,
        url: `https://github.com/${github.repo}/issues/${github.number}`,
      }
    : null;

function toPublicIssue(issue) {
  return {
    id: String(issue._id),
    projectId: String(issue.project),
    title: issue.title,
    description: issue.description,
    reporter: toPerson(issue.reporter),
    assignee: toPerson(issue.assignee),
    severity: issue.severity,
    priority: issue.priority,
    status: issue.status,
    labels: (issue.labels ?? []).map(String),
    dueDate: issue.dueDate?.toISOString().slice(0, 10) ?? null,
    version: issue.version,
    archivedAt: issue.archivedAt,
    github: toPublicSource(issue.github),
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt,
  };
}

const issueNotFound = () => new AppError(404, 'ISSUE_NOT_FOUND', 'Issue not found.');

// Writing to the project makes this conflict with a simultaneous removal of the assignee.
export async function reserveAssignee(projectId, assignee, session) {
  const result = await Project.updateOne(
    { _id: projectId, members: assignee, viewers: { $ne: assignee } },
    { $set: { updatedAt: new Date() } },
    { session },
  );
  if (result.matchedCount === 0) {
    throw new AppError(400, 'ASSIGNEE_NOT_MEMBER', 'The assignee must be a project member who can work on issues.');
  }
}

// Saves an issue change and its activity records together, or not at all.
async function changeIssue(request, version, applyChange, { isRestoring = false, role } = {}) {
  const saved = await mongoose.connection.transaction(async (session) => {
    const context = await reserveAccess(request, session, role);
    const issue = await Issue.findById(request.issue._id).session(session);
    if (!issue) throw issueNotFound();
    if (isRestoring && !issue.archivedAt) {
      throw new AppError(409, 'ISSUE_NOT_ARCHIVED', 'This issue is not archived.');
    }
    if (!isRestoring && issue.archivedAt) {
      throw new AppError(409, 'ISSUE_ARCHIVED', 'This issue is archived and cannot be changed.');
    }
    if (issue.version !== version) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'This issue was changed by someone else. Reload and try again.',
      );
    }
    const entries = await applyChange(issue, context, session);
    if (entries.length > 0) {
      await issue.save({ session });
      await recordActivity(entries, context, issue, session);
    }
    return issue;
  });
  return getIssueDetails(saved);
}

export async function getIssueForMember(issueId, userId) {
  const issue = await Issue.findById(issueId);
  const project = issue && (await findProjectFor(issue.project, userId));
  if (!project) throw issueNotFound();
  return { issue, project };
}

export async function getIssueDetails(issue) {
  return toPublicIssue(await Issue.populate(issue, PEOPLE));
}

// The history keeps label names, so it still makes sense after a label is deleted.
function labelNames(project, labelIds) {
  return labelIds.map((id) => {
    const label = project.labels.id(id);
    if (!label) throw new AppError(400, 'LABEL_NOT_FOUND', 'One of these labels no longer exists.');
    return label.name;
  });
}

function changeLabels(project, issue, labelIds) {
  const current = issue.labels.map(String).filter((id) => project.labels.id(id));
  const changes = {
    added: labelNames(project, labelIds.filter((id) => !current.includes(id))),
    removed: labelNames(project, current.filter((id) => !labelIds.includes(id))),
  };
  if (changes.added.length + changes.removed.length === 0) return [];
  issue.labels = labelIds;
  return [{ action: 'LABELS_CHANGED', changes }];
}

export async function createIssue(request, input) {
  const created = await mongoose.connection.transaction(async (session) => {
    const context = await reserveAccess(request, session);
    const { project, userId } = context;
    labelNames(project, input.labels);
    if (input.assignee) await reserveAssignee(project._id, input.assignee, session);
    const [issue] = await Issue.create([{ ...input, project: project._id, reporter: userId }], {
      session,
    });
    await recordActivity([{ action: 'ISSUE_CREATED' }], context, issue, session);
    return issue;
  });
  return getIssueDetails(created);
}

export function issueFilter(query) {
  const { search, state, status, assignee, label, dueFrom, dueTo, archived } = query;
  const filter = { archivedAt: archived ? { $ne: null } : null };
  if (state || status) {
    filter.status = {
      ...(status && { $eq: status }),
      ...(state && { [state === 'open' ? '$nin' : '$in']: FINISHED_STATUSES }),
    };
  }
  for (const field of ['severity', 'priority']) {
    if (query[field]) filter[field] = query[field];
  }
  if (assignee) {
    filter.assignee = assignee === 'unassigned' ? null : new mongoose.Types.ObjectId(assignee);
  }
  if (label) filter.labels = new mongoose.Types.ObjectId(label);
  if (dueFrom || dueTo) {
    filter.dueDate = { ...(dueFrom && { $gte: dueFrom }), ...(dueTo && { $lte: dueTo }) };
  }
  if (search) filter.title = containsText(search);
  return filter;
}

export async function findIssues(filter, query) {
  const { page, limit, sort } = query;

  const direction = sort.startsWith('-') ? -1 : 1;
  const orders = {
    priority: { priorityRank: direction, createdAt: -1, _id: -1 },
    dueDate: { hasNoDueDate: 1, dueDate: direction, createdAt: -1, _id: -1 },
    createdAt: { createdAt: direction, _id: direction },
  };

  const [issues, total] = await Promise.all([
    Issue.aggregate([
      { $match: filter },
      {
        $addFields: {
          priorityRank: { $indexOfArray: [LEVELS, '$priority'] },
          hasNoDueDate: { $not: ['$dueDate'] },
        },
      },
      { $sort: orders[sort.replace('-', '')] },
      { $skip: (page - 1) * limit },
      { $limit: limit },
    ]),
    Issue.countDocuments(filter),
  ]);
  await Issue.populate(issues, PEOPLE);
  return { issues: issues.map(toPublicIssue), pagination: paginationResult(query, total) };
}

export const listIssues = (project, query) =>
  findIssues({ ...issueFilter(query), project: project._id }, query);

export function updateIssue(request, { version, labels, ...changes }) {
  return changeIssue(request, version, async (issue, { project }, session) => {
    if (issue.status === 'CLOSED') {
      throw new AppError(409, 'ISSUE_CLOSED', 'A closed issue cannot be edited.');
    }
    const entries = labels ? changeLabels(project, issue, labels) : [];
    for (const [field, value] of Object.entries(changes)) {
      const from = issue[field];
      issue[field] = value;
      if (issue.isModified(field)) {
        entries.push({ action: FIELD_ACTIONS[field], changes: { from, to: issue[field] } });
      }
    }
    if (issue.isModified('assignee') && issue.assignee) {
      await reserveAssignee(issue.project, issue.assignee, session);
    }
    return entries;
  });
}

export function transitionIssue(request, { version, status, reason }) {
  return changeIssue(request, version, (issue, context) => {
    assertTransitionAllowed({ ...context, issue }, status, reason);
    const from = issue.status;
    issue.status = status;
    return [
      {
        action: isReopening(from, status) ? 'ISSUE_REOPENED' : 'STATUS_CHANGED',
        changes: { from, to: status, ...(reason && { reason }) },
      },
    ];
  });
}

export function archiveIssue(request, { version }) {
  const archive = (issue) => {
    issue.archivedAt = new Date();
    return [{ action: 'ISSUE_ARCHIVED' }];
  };
  return changeIssue(request, version, archive, { role: 'admin' });
}

export function restoreIssue(request, { version }) {
  const canWork = (project, userId) =>
    project.members.some((id) => id.equals(userId)) && givenRole(project, userId) !== 'viewer';
  const restore = (issue, { project }) => {
    const entries = [{ action: 'ISSUE_RESTORED' }];
    issue.archivedAt = null;
    // The assignee may have left the project while the issue was archived.
    if (issue.assignee && !canWork(project, issue.assignee)) {
      entries.push({ action: 'ASSIGNEE_CHANGED', changes: { from: issue.assignee, to: null } });
      issue.assignee = null;
    }
    return entries;
  };
  return changeIssue(request, version, restore, { isRestoring: true, role: 'admin' });
}

export async function unassignOpenIssues(context, memberId, session) {
  const issues = await Issue.find({
    project: context.project._id,
    assignee: memberId,
    status: { $ne: 'CLOSED' },
    archivedAt: null,
  })
    .select('_id')
    .session(session);
  if (issues.length === 0) return;

  await Issue.updateMany(
    { _id: { $in: issues.map((issue) => issue._id) } },
    { $set: { assignee: null }, $inc: { version: 1 } },
    { session },
  );
  const changes = { from: new mongoose.Types.ObjectId(memberId), to: null };
  for (const issue of issues) {
    await recordActivity([{ action: 'ASSIGNEE_CHANGED', changes }], context, issue, session);
  }
}
