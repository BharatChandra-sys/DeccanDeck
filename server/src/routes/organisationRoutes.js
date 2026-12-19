import { Router } from 'express';
import * as organisationController from '../controllers/organisationController.js';
import {
  requireOrganisationManager,
  requireOrganisationMember,
} from '../middleware/organisationAccess.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const organisationRoutes = Router();

const member = requireOrganisationMember;
const manager = [requireOrganisationMember, requireOrganisationManager];

organisationRoutes.use(requireAuth);

organisationRoutes.get('/', organisationController.listOrganisations);
organisationRoutes.post('/', organisationController.createOrganisation);
organisationRoutes.get('/:organisationId', member, organisationController.getOrganisation);
organisationRoutes.patch('/:organisationId', manager, organisationController.renameOrganisation);
organisationRoutes.get('/:organisationId/projects', member, organisationController.listProjects);
organisationRoutes.post('/:organisationId/leave', member, organisationController.leaveOrganisation);
organisationRoutes.get('/:organisationId/history', manager, organisationController.listHistory);

organisationRoutes.patch(
  '/:organisationId/people/:userId',
  manager,
  organisationController.changePerson,
);
organisationRoutes.delete(
  '/:organisationId/people/:userId',
  manager,
  organisationController.removePerson,
);

organisationRoutes.get('/:organisationId/invites', manager, organisationController.listInvites);
organisationRoutes.post('/:organisationId/invites', manager, organisationController.createInvite);
organisationRoutes.delete(
  '/:organisationId/invites/:inviteId',
  manager,
  organisationController.cancelInvite,
);

// The token is sent in the body, because addresses are written to the log.
export const inviteRoutes = Router();

inviteRoutes.post('/read', organisationController.readInvite);
inviteRoutes.post('/accept', requireAuth, organisationController.acceptInvite);
