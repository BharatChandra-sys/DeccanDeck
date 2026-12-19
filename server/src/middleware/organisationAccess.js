import { getMembership } from '../services/organisationService.js';
import { MANAGER_ROLES } from '../services/projectAccess.js';
import { AppError } from '../utils/AppError.js';
import { objectIdSchema } from '../validators/commonValidators.js';

export async function requireOrganisationMember(req, res, next) {
  const organisationId = objectIdSchema.parse(req.params.organisationId);
  req.membership = await getMembership(organisationId, req.userId);
  req.organisation = req.membership.organisation;
  next();
}

export function requireOrganisationManager(req, res, next) {
  if (!MANAGER_ROLES.includes(req.membership.role)) {
    throw new AppError(
      403,
      'ORGANISATION_ROLE_REQUIRED',
      'Only owners and admins of the organisation can do this.',
    );
  }
  next();
}
