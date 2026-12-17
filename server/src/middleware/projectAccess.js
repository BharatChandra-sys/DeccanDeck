import { hasRole } from '../services/permissions.js';
import { getProjectForMember } from '../services/projectService.js';
import { AppError } from '../utils/AppError.js';
import { objectIdSchema } from '../validators/commonValidators.js';

export async function requireProjectMember(req, res, next) {
  req.project = await getProjectForMember(
    objectIdSchema.parse(req.params.projectId),
    req.userId,
  );
  next();
}

const NEEDS = {
  owner: 'Only the project owner can do this.',
  admin: 'Only the project owner or an admin can do this.',
  member: 'Viewers can read this project but not change it.',
};

export const requireRole = (minimum) => (req, res, next) => {
  if (!hasRole(req.project, req.userId, minimum)) {
    throw new AppError(403, 'ROLE_REQUIRED', NEEDS[minimum]);
  }
  next();
};

export function requireActiveProject(req, res, next) {
  if (req.project.archivedAt) {
    throw new AppError(409, 'PROJECT_ARCHIVED', 'This project is archived and cannot be changed.');
  }
  next();
}
