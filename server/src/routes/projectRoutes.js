import { Router } from 'express';
import * as issueController from '../controllers/issueController.js';
import * as projectController from '../controllers/projectController.js';
import {
  requireActiveProject,
  requireProjectMember,
  requireProjectOwner,
} from '../middleware/projectAccess.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const projectRoutes = Router();

const ownerOfActiveProject = [requireProjectMember, requireProjectOwner, requireActiveProject];

projectRoutes.use(requireAuth);

projectRoutes.post('/', projectController.createProject);
projectRoutes.get('/', projectController.listProjects);
projectRoutes.get('/:projectId', requireProjectMember, projectController.getProject);
projectRoutes.patch('/:projectId', ownerOfActiveProject, projectController.updateProject);
projectRoutes.post('/:projectId/archive', ownerOfActiveProject, projectController.archiveProject);
projectRoutes.post('/:projectId/members', ownerOfActiveProject, projectController.addMember);
projectRoutes.delete(
  '/:projectId/members/:userId',
  ownerOfActiveProject,
  projectController.removeMember,
);

projectRoutes.get('/:projectId/issues', requireProjectMember, issueController.listIssues);
projectRoutes.post(
  '/:projectId/issues',
  requireProjectMember,
  requireActiveProject,
  issueController.createIssue,
);
