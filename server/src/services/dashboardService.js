import { Issue, LEVELS, STATUSES } from '../models/Issue.js';

const FINISHED = ['RESOLVED', 'CLOSED'];

export async function getDashboard(project, userId) {
  const base = { project: project._id, archivedAt: null };
  const [groups, assignedToMe] = await Promise.all([
    Issue.aggregate([
      { $match: base },
      { $group: { _id: { status: '$status', severity: '$severity' }, count: { $sum: 1 } } },
    ]),
    Issue.countDocuments({ ...base, assignee: userId, status: { $nin: FINISHED } }),
  ]);

  const countWhere = (matches) =>
    groups.filter(({ _id }) => matches(_id)).reduce((sum, { count }) => sum + count, 0);
  const isOpen = ({ status }) => !FINISHED.includes(status);

  return {
    total: countWhere(() => true),
    open: countWhere(isOpen),
    openCritical: countWhere((group) => isOpen(group) && group.severity === 'CRITICAL'),
    assignedToMe,
    byStatus: Object.fromEntries(
      STATUSES.map((status) => [status, countWhere((group) => group.status === status)]),
    ),
    bySeverity: Object.fromEntries(
      LEVELS.map((severity) => [severity, countWhere((group) => group.severity === severity)]),
    ),
  };
}
