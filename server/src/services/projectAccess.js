import { Membership } from '../models/Membership.js';
import { Project } from '../models/Project.js';
import { AppError } from '../utils/AppError.js';
import { hasRole } from './permissions.js';

export const MANAGER_ROLES = ['owner', 'admin'];

// Returns null for anyone who may not see the project, as if it did not exist.
export async function findProjectFor(projectId, userId) {
  const project = await Project.findById(projectId);
  if (!project) return null;
  const isManager =
    project.organisation &&
    (await Membership.exists({
      organisation: project.organisation,
      user: userId,
      role: { $in: MANAGER_ROLES },
    }));
  if (isManager) project.$locals.manager = String(userId);
  return isManager || project.members.some((id) => id.equals(userId)) ? project : null;
}

// Writing to the membership makes this conflict with a simultaneous removal of the person.
export async function reserveMembership(organisation, userId, session, roles) {
  const result = await Membership.updateOne(
    { organisation, user: userId, ...(roles && { role: { $in: roles } }) },
    { $set: { updatedAt: new Date() } },
    { session },
  );
  return result.matchedCount === 1;
}

// The role was checked before the transaction began, and may have been taken away since then.
// Writing to the project makes a simultaneous change of access conflict with this one.
export async function reserveAccess(context, session, minimum = 'member') {
  const { userId } = context;
  const project = await Project.findByIdAndUpdate(
    context.project._id,
    { $set: { updatedAt: new Date() } },
    { session, returnDocument: 'after' },
  );
  const isManager =
    project?.organisation &&
    (await reserveMembership(project.organisation, userId, session, MANAGER_ROLES));
  if (!project || (!isManager && !project.members.some((id) => id.equals(userId)))) {
    throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found.');
  }
  if (isManager) project.$locals.manager = String(userId);
  if (!hasRole(project, userId, minimum)) {
    throw new AppError(403, 'ROLE_REQUIRED', 'Your role in this project no longer allows this.');
  }
  if (project.archivedAt) {
    throw new AppError(409, 'PROJECT_ARCHIVED', 'This project is archived and cannot be changed.');
  }
  return { ...context, project };
}

export async function assertInOrganisation(organisation, userId, session) {
  if (organisation && !(await reserveMembership(organisation, userId, session))) {
    throw new AppError(
      409,
      'NOT_IN_ORGANISATION',
      'This project belongs to an organisation. Invite this person to the organisation first.',
    );
  }
}
