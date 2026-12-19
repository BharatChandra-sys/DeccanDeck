import { Membership } from '../models/Membership.js';
import { Project } from '../models/Project.js';
import { AppError } from '../utils/AppError.js';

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

export async function assertInOrganisation(organisation, userId, session) {
  if (organisation && !(await reserveMembership(organisation, userId, session))) {
    throw new AppError(
      409,
      'NOT_IN_ORGANISATION',
      'This project belongs to an organisation. Invite this person to the organisation first.',
    );
  }
}
