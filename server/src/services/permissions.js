import { AppError } from '../utils/AppError.js';

export const ASSIGNABLE_ROLES = ['admin', 'member', 'viewer'];

const RANK = { viewer: 0, member: 1, admin: 2, owner: 3 };
const includes = (ids, userId) => ids.some((id) => id.equals(userId));

export function roleOf(project, userId) {
  if (project.owner.equals(userId)) return 'owner';
  if (includes(project.admins, userId)) return 'admin';
  if (includes(project.viewers, userId)) return 'viewer';
  return 'member';
}

export const hasRole = (project, userId, minimum) =>
  RANK[roleOf(project, userId)] >= RANK[minimum];

// Only the owner decides who is an admin, so admins cannot promote or remove each other.
export function assertCanManage(project, userId, ...roles) {
  const minimum = roles.includes('admin') ? 'owner' : 'admin';
  if (!hasRole(project, userId, minimum)) {
    throw new AppError(
      403,
      'ROLE_REQUIRED',
      'Only the project owner can add, change or remove admins.',
    );
  }
}
