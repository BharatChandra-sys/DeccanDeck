import mongoose from 'mongoose';
import { FINISHED_STATUSES, Issue } from '../models/Issue.js';
import { Project } from '../models/Project.js';
import { containsText } from '../utils/containsText.js';
import { findIssues, issueFilter } from './issueService.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_PROJECT_MATCHES = 6;

// Every list here starts from the projects this person is in, so nothing else can show up.
const activeProjectIds = (userId) => Project.distinct('_id', { members: userId, archivedAt: null });

async function withProjectNames({ issues, ...rest }) {
  const projects = await Project.find({ _id: { $in: issues.map((issue) => issue.projectId) } })
    .select('name')
    .lean();
  const names = new Map(projects.map(({ _id, name }) => [String(_id), name]));
  return {
    issues: issues.map((issue) => ({ ...issue, projectName: names.get(issue.projectId) })),
    ...rest,
  };
}

export async function listMyIssues(userId, { relation, ...query }) {
  const filter = {
    ...issueFilter(query),
    project: { $in: await activeProjectIds(userId) },
    [relation]: new mongoose.Types.ObjectId(userId),
  };
  return withProjectNames(await findIssues(filter, query));
}

export async function getMySummary(userId, { today }) {
  const open = {
    project: { $in: await activeProjectIds(userId) },
    archivedAt: null,
    status: { $nin: FINISHED_STATUSES },
  };
  const mine = { ...open, assignee: userId };
  const nextWeek = new Date(today.getTime() + 7 * DAY_MS);
  const [assigned, overdue, dueSoon, reported] = await Promise.all([
    Issue.countDocuments(mine),
    Issue.countDocuments({ ...mine, dueDate: { $ne: null, $lt: today } }),
    Issue.countDocuments({ ...mine, dueDate: { $gte: today, $lte: nextWeek } }),
    Issue.countDocuments({ ...open, reporter: userId }),
  ]);
  return { assigned, overdue, dueSoon, reported };
}

export async function searchEverything(userId, { q, ...query }) {
  const projectIds = await activeProjectIds(userId);
  const [projects, found] = await Promise.all([
    Project.find({ members: userId, name: containsText(q) })
      .sort({ name: 1 })
      .limit(MAX_PROJECT_MATCHES),
    findIssues({ ...issueFilter({ search: q }), project: { $in: projectIds } }, query),
  ]);
  return {
    projects: projects.map(({ id, name, description, archivedAt }) => ({
      id,
      name,
      description,
      archivedAt,
    })),
    ...(await withProjectNames(found)),
  };
}
