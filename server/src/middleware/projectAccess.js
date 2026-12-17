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

export function requireProjectOwner(req, res, next) {
  if (!req.project.owner.equals(req.userId)) {
    throw new AppError(403, 'OWNER_REQUIRED', 'Only the project owner can do this.');
  }
  next();
}

export function requireActiveProject(req, res, next) {
  if (req.project.archivedAt) {
    throw new AppError(409, 'PROJECT_ARCHIVED', 'This project is archived and cannot be changed.');
  }
  next();
}
