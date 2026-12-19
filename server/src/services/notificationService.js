import { Comment } from '../models/Comment.js';
import { Notification } from '../models/Notification.js';
import { Project } from '../models/Project.js';
import { paginationResult } from '../utils/pagination.js';

const peopleOn = (issue) => [issue.reporter, issue.assignee];

// Which activity is worth telling someone about, who hears it, and what they need to know.
const RULES = {
  ISSUE_CREATED: ({ issue }) => ({ type: 'ASSIGNED', to: [issue.assignee] }),
  ISSUE_IMPORTED: ({ issue }) => ({ type: 'ASSIGNED', to: [issue.assignee] }),
  ASSIGNEE_CHANGED: ({ changes }) => ({ type: 'ASSIGNED', to: [changes.to] }),
  STATUS_CHANGED: ({ issue, changes }) => ({
    type: 'STATUS_CHANGED',
    to: peopleOn(issue),
    details: { status: changes.to },
  }),
  ISSUE_REOPENED: ({ issue, changes }) => ({
    type: 'REOPENED',
    to: peopleOn(issue),
    details: { reason: changes.reason },
  }),
  GITHUB_CLOSED: ({ issue }) => ({ type: 'GITHUB_CLOSED', to: peopleOn(issue) }),
  MEMBER_ADDED: ({ changes }) => ({
    type: 'ADDED_TO_PROJECT',
    to: [changes.member],
    details: { role: changes.role },
  }),
  MEMBER_ROLE_CHANGED: ({ changes }) => ({
    type: 'ROLE_CHANGED',
    to: [changes.member],
    details: { role: changes.to },
  }),
};

async function notify({ project, issue, userId }, { type, to, details = null }, session) {
  const members = new Set(project.members.map(String));
  const recipients = [...new Set(to.filter(Boolean).map(String))].filter(
    (id) => id !== String(userId) && members.has(id),
  );
  if (recipients.length === 0) return;
  await Notification.insertMany(
    recipients.map((recipient) => ({
      recipient,
      actor: userId,
      project: project._id,
      issue: issue?._id ?? null,
      type,
      details,
    })),
    { session },
  );
}

export async function notifyAboutActivity(entries, { project, userId }, issue, session) {
  for (const { action, changes } of entries) {
    const notice = RULES[action]?.({ issue, changes });
    if (notice) await notify({ project, issue, userId }, notice, session);
  }
}

export async function notifyAboutComment({ project, issue, userId }, session) {
  const authors = await Comment.distinct('author', { issue: issue._id }).session(session);
  const to = [...peopleOn(issue), ...authors];
  await notify({ project, issue, userId }, { type: 'COMMENTED', to }, session);
}

const toPerson = (user) => (user ? { id: String(user._id), name: user.name } : null);

export async function listNotifications(userId, { page, limit, unread }) {
  // Someone who left a project must not keep reading about it.
  const projects = await Project.find({ members: userId }).select('name').lean();
  const names = new Map(projects.map(({ _id, name }) => [String(_id), name]));
  const all = { recipient: userId, project: { $in: projects.map(({ _id }) => _id) } };
  const onlyUnread = { ...all, readAt: null };
  const filter = unread ? onlyUnread : all;

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('actor', 'name')
      .populate('issue', 'title')
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments(onlyUnread),
  ]);
  return {
    notifications: items.map((item) => ({
      id: String(item._id),
      type: item.type,
      actor: toPerson(item.actor),
      project: { id: String(item.project), name: names.get(String(item.project)) },
      issue: item.issue ? { id: String(item.issue._id), title: item.issue.title } : null,
      details: item.details,
      isRead: Boolean(item.readAt),
      createdAt: item.createdAt,
    })),
    unreadCount,
    pagination: paginationResult({ page, limit }, total),
  };
}

export async function markAsRead(userId, id) {
  await Notification.updateMany(
    { recipient: userId, readAt: null, ...(id && { _id: id }) },
    { $set: { readAt: new Date() } },
  );
}
