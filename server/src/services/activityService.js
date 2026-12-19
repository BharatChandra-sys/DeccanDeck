import { ActivityLog } from '../models/ActivityLog.js';
import { User } from '../models/User.js';
import { paginationResult } from '../utils/pagination.js';
import { notifyAboutActivity } from './notificationService.js';

const toPerson = (user) => (user ? { id: String(user._id), name: user.name } : null);

// issue is null for changes to the project itself.
export async function recordActivity(entries, context, issue, session) {
  const { project, userId, requestId } = context;
  await ActivityLog.create(
    entries.map((entry) => ({
      ...entry,
      project: project._id,
      issue: issue?._id ?? null,
      actor: userId,
      requestId,
    })),
    { session, ordered: true },
  );
  await notifyAboutActivity(entries, context, issue, session);
}

const PEOPLE_IN = {
  ASSIGNEE_CHANGED: ['from', 'to'],
  COMMENT_DELETED: ['author'],
  MEMBER_ADDED: ['member'],
  MEMBER_REMOVED: ['member'],
  MEMBER_LEFT: ['member'],
  PROJECT_OWNER_CHANGED: ['to'],
  MEMBER_ROLE_CHANGED: ['member'],
};

async function nameThePeople(logs) {
  const fieldsOf = (log) => (log.changes && PEOPLE_IN[log.action]) || [];
  const idsIn = (log) => fieldsOf(log).map((field) => log.changes[field]);
  const ids = logs.flatMap(idsIn).filter(Boolean);
  const users = await User.find({ _id: { $in: ids } }).select('name');
  const people = new Map(users.map((user) => [user.id, toPerson(user)]));
  for (const log of logs) {
    for (const field of fieldsOf(log)) {
      log.changes[field] = people.get(String(log.changes[field])) ?? null;
    }
  }
}

async function listLogs(filter, query) {
  const [logs, total] = await Promise.all([
    ActivityLog.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .populate('actor', 'name')
      .populate('issue', 'title')
      .lean(),
    ActivityLog.countDocuments(filter),
  ]);
  await nameThePeople(logs);
  return {
    activity: logs.map((log) => ({
      id: String(log._id),
      action: log.action,
      actor: toPerson(log.actor),
      issue: log.issue ? { id: String(log.issue._id), title: log.issue.title } : null,
      changes: log.changes,
      createdAt: log.createdAt,
    })),
    pagination: paginationResult(query, total),
  };
}

export const listIssueActivity = (issue, query) => listLogs({ issue: issue._id }, query);

export const listProjectActivity = (project, { about, actor, ...query }) =>
  listLogs(
    {
      project: project._id,
      ...(actor && { actor }),
      ...(about && { issue: about === 'issues' ? { $ne: null } : null }),
    },
    query,
  );
