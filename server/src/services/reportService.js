import { ActivityLog } from '../models/ActivityLog.js';
import { FINISHED_STATUSES, Issue } from '../models/Issue.js';
import { User } from '../models/User.js';
import { findIssues } from './issueService.js';

const WEEKS = 8;
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

// Weeks start on Monday, in UTC.
function startOfWeek(date) {
  const midnight = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return midnight - ((date.getUTCDay() + 6) % 7) * DAY_MS;
}

function median(values) {
  if (values.length === 0) return null;
  const sorted = values.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

async function getWorkload(open) {
  const groups = await Issue.aggregate([
    { $match: open },
    {
      $group: {
        _id: '$assignee',
        open: { $sum: 1 },
        inProgress: { $sum: { $cond: [{ $eq: ['$status', 'IN_PROGRESS'] }, 1, 0] } },
      },
    },
    { $sort: { open: -1, _id: 1 } },
  ]);
  const users = await User.find({ _id: { $in: groups.map(({ _id }) => _id) } }).select('name');
  const names = new Map(users.map((user) => [user.id, user.name]));
  return groups.map(({ _id, open: count, inProgress }) => ({
    person: _id ? { id: String(_id), name: names.get(String(_id)) ?? 'Deleted user' } : null,
    open: count,
    inProgress,
  }));
}

export async function getReport(project, now = new Date()) {
  const firstWeek = startOfWeek(now) - (WEEKS - 1) * WEEK_MS;
  const recent = { project: project._id, createdAt: { $gte: new Date(firstWeek) } };
  const open = { project: project._id, archivedAt: null, status: { $nin: FINISHED_STATUSES } };
  const week = { $dateTrunc: { date: '$createdAt', unit: 'week', startOfWeek: 'monday' } };

  const [reported, resolutions, workload, oldest] = await Promise.all([
    Issue.aggregate([{ $match: recent }, { $group: { _id: week, count: { $sum: 1 } } }]),
    ActivityLog.aggregate([
      { $match: { ...recent, action: 'STATUS_CHANGED', 'changes.to': 'RESOLVED' } },
      { $group: { _id: '$issue', resolvedAt: { $max: '$createdAt' } } },
    ]),
    getWorkload(open),
    findIssues(open, { page: 1, limit: 5, sort: 'createdAt' }),
  ]);

  // An issue that was reopened and is still open does not count as resolved.
  const finished = await Issue.find({
    _id: { $in: resolutions.map(({ _id }) => _id) },
    status: { $in: FINISHED_STATUSES },
  }).select('createdAt');
  const reportedAt = new Map(finished.map((issue) => [issue.id, issue.createdAt]));
  const resolved = resolutions.filter(({ _id }) => reportedAt.has(String(_id)));

  const reportedIn = new Map(reported.map(({ _id, count }) => [_id.getTime(), count]));
  const resolvedIn = Map.groupBy(resolved, ({ resolvedAt }) => startOfWeek(resolvedAt));
  return {
    weeks: Array.from({ length: WEEKS }, (_, index) => {
      const start = firstWeek + index * WEEK_MS;
      return {
        start: new Date(start).toISOString().slice(0, 10),
        reported: reportedIn.get(start) ?? 0,
        resolved: resolvedIn.get(start)?.length ?? 0,
      };
    }),
    medianDaysToResolve: median(
      resolved.map(({ _id, resolvedAt }) => (resolvedAt - reportedAt.get(String(_id))) / DAY_MS),
    ),
    workload,
    oldestOpen: oldest.issues,
  };
}
