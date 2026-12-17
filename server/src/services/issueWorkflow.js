import { AppError } from '../utils/AppError.js';
import { hasRole } from './permissions.js';

const isManager = ({ project, userId }) => hasRole(project, userId, 'admin');
const isAssignee = ({ issue, userId }) => Boolean(issue.assignee?.equals(userId));
const isReporter = ({ issue, userId }) => issue.reporter.equals(userId);

const anyMember = () => true;
const managerOrAssignee = (context) => isManager(context) || isAssignee(context);
const managerOrReporter = (context) => isManager(context) || isReporter(context);

const TRANSITIONS = {
  REPORTED: { TRIAGED: anyMember },
  TRIAGED: { IN_PROGRESS: managerOrAssignee },
  IN_PROGRESS: { RESOLVED: managerOrAssignee },
  RESOLVED: { CLOSED: managerOrReporter, IN_PROGRESS: managerOrReporter },
  CLOSED: {},
};

export const isReopening = (from, to) => from === 'RESOLVED' && to === 'IN_PROGRESS';

export function assertTransitionAllowed(context, status, reason) {
  const from = context.issue.status;
  const isPermitted = TRANSITIONS[from][status];
  if (!isPermitted) {
    throw new AppError(
      409,
      'INVALID_TRANSITION',
      `An issue cannot move from ${from} to ${status}.`,
    );
  }
  if (!isPermitted(context)) {
    throw new AppError(
      403,
      'TRANSITION_FORBIDDEN',
      'You do not have permission to make this status change.',
    );
  }
  if (isReopening(from, status) && !reason) {
    throw new AppError(400, 'REASON_REQUIRED', 'Give a reason for reopening this issue.');
  }
}
