import mongoose from 'mongoose';
import { ActivityLog } from '../models/ActivityLog.js';
import { FINISHED_STATUSES, Issue, LEVELS } from '../models/Issue.js';
import { Project } from '../models/Project.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { paginationResult } from '../utils/pagination.js';
import { assertTransitionAllowed, isReopening } from './issueWorkflow.js';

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
    dueDate: issue.dueDate?.toISOString().slice(0, 10) ?? null,
    version: issue.version,
    archivedAt: issue.archivedAt,
    github: toPublicSource(issue.github),
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt,
  };
}

const issueNotFound = () => new AppError(404, 'ISSUE_NOT_FOUND', 'Issue not found.');

export async function recordActivity(entries, { project, userId, requestId }, issue, session) {
  await ActivityLog.create(
    entries.map((entry) => ({
      ...entry,
      project: project._id,
      issue: issue._id,
      actor: userId,
      requestId,
    })),
    { session, ordered: true },
  );
}

// Writing to the project makes this conflict with a simultaneous removal of the assignee.
export async function reserveAssignee(projectId, assignee, session) {
  const result = await Project.updateOne(
    { _id: projectId, members: assignee },
    { $set: { updatedAt: new Date() } },
    { session },
  );
  if (result.matchedCount === 0) {
    throw new AppError(400, 'ASSIGNEE_NOT_MEMBER', 'The assignee must be a project member.');
  }
}

// Saves an issue change and its activity records together, or not at all.
async function changeIssue(context, version, applyChange) {
  const saved = await mongoose.connection.transaction(async (session) => {
    const issue = await Issue.findById(context.issue._id).session(session);
    if (!issue) throw issueNotFound();
    if (issue.archivedAt) {
      throw new AppError(409, 'ISSUE_ARCHIVED', 'This issue is archived and cannot be changed.');
    }
    if (issue.version !== version) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'This issue was changed by someone else. Reload and try again.',
      );
    }
    const entries = await applyChange(issue, session);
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
  const project = issue && (await Project.findOne({ _id: issue.project, members: userId }));
  if (!project) throw issueNotFound();
  return { issue, project };
}

export async function getIssueDetails(issue) {
  return toPublicIssue(await Issue.populate(issue, PEOPLE));
}

export async function createIssue(context, input) {
  const { project, userId } = context;
  const created = await mongoose.connection.transaction(async (session) => {
    if (input.assignee) await reserveAssignee(project._id, input.assignee, session);
    const [issue] = await Issue.create([{ ...input, project: project._id, reporter: userId }], {
      session,
    });
    await recordActivity([{ action: 'ISSUE_CREATED' }], context, issue, session);
    return issue;
  });
  return getIssueDetails(created);
}

export async function listIssues(project, query) {
  const { page, limit, search, state, status, assignee, archived, sort } = query;
  const filter = { project: project._id, archivedAt: archived ? { $ne: null } : null };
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
  if (search) {
    filter.title = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  }

  const direction = sort.startsWith('-') ? -1 : 1;
  const order = sort.endsWith('priority')
    ? { priorityRank: direction, createdAt: -1, _id: -1 }
    : { createdAt: direction, _id: direction };

  const [issues, total] = await Promise.all([
    Issue.aggregate([
      { $match: filter },
      { $addFields: { priorityRank: { $indexOfArray: [LEVELS, '$priority'] } } },
      { $sort: order },
      { $skip: (page - 1) * limit },
      { $limit: limit },
    ]),
    Issue.countDocuments(filter),
  ]);
  await Issue.populate(issues, PEOPLE);
  return { issues: issues.map(toPublicIssue), pagination: paginationResult(query, total) };
}

export function updateIssue(context, { version, ...changes }) {
  return changeIssue(context, version, async (issue, session) => {
    if (issue.status === 'CLOSED') {
      throw new AppError(409, 'ISSUE_CLOSED', 'A closed issue cannot be edited.');
    }
    const entries = [];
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

export function transitionIssue(context, { version, status, reason }) {
  return changeIssue(context, version, (issue) => {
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

export function archiveIssue(context, { version }) {
  return changeIssue(context, version, (issue) => {
    issue.archivedAt = new Date();
    return [{ action: 'ISSUE_ARCHIVED' }];
  });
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

export async function listActivity(issue, query) {
  const filter = { issue: issue._id };
  const [logs, total] = await Promise.all([
    ActivityLog.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .populate('actor', 'name')
      .lean(),
    ActivityLog.countDocuments(filter),
  ]);

  const assigneeLogs = logs.filter((log) => log.action === 'ASSIGNEE_CHANGED');
  const userIds = assigneeLogs.flatMap(({ changes }) => [changes.from, changes.to]).filter(Boolean);
  const users = await User.find({ _id: { $in: userIds } }).select('name');
  const people = new Map(users.map((user) => [user.id, toPerson(user)]));
  for (const log of assigneeLogs) {
    log.changes = {
      from: people.get(String(log.changes.from)) ?? null,
      to: people.get(String(log.changes.to)) ?? null,
    };
  }

  return {
    activity: logs.map((log) => ({
      id: String(log._id),
      action: log.action,
      actor: toPerson(log.actor),
      changes: log.changes,
      createdAt: log.createdAt,
    })),
    pagination: paginationResult(query, total),
  };
}
