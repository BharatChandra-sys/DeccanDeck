import { Router } from 'express';
import * as githubController from '../controllers/githubController.js';
import * as issueController from '../controllers/issueController.js';
import * as projectController from '../controllers/projectController.js';
import { githubRateLimit } from '../middleware/githubRateLimit.js';
import {
  requireActiveProject,
  requireProjectMember,
  requireRole,
} from '../middleware/projectAccess.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const projectRoutes = Router();

const withRole = (role) => [requireProjectMember, requireRole(role), requireActiveProject];

projectRoutes.use(requireAuth);

projectRoutes.post('/', projectController.createProject);
projectRoutes.get('/', projectController.listProjects);
projectRoutes.get('/:projectId', requireProjectMember, projectController.getProject);
projectRoutes.patch('/:projectId', withRole('admin'), projectController.updateProject);
projectRoutes.post('/:projectId/archive', withRole('owner'), projectController.archiveProject);
projectRoutes.post(
  '/:projectId/restore',
  requireProjectMember,
  requireRole('owner'),
  projectController.restoreProject,
);
projectRoutes.post('/:projectId/leave', requireProjectMember, projectController.leaveProject);

projectRoutes.post('/:projectId/labels', withRole('admin'), projectController.addLabel);
projectRoutes.patch('/:projectId/labels/:labelId', withRole('admin'), projectController.updateLabel);
projectRoutes.delete('/:projectId/labels/:labelId', withRole('admin'), projectController.removeLabel);

projectRoutes.post('/:projectId/members', withRole('admin'), projectController.addMember);
projectRoutes.patch('/:projectId/members/:userId', withRole('admin'), projectController.changeRole);
projectRoutes.delete(
  '/:projectId/members/:userId',
  withRole('admin'),
  projectController.removeMember,
);

projectRoutes.get('/:projectId/activity', requireProjectMember, projectController.listActivity);

projectRoutes.get('/:projectId/issues', requireProjectMember, issueController.listIssues);
projectRoutes.post(
  '/:projectId/issues',
  withRole('member'),
  issueController.createIssue,
);

projectRoutes.get('/:projectId/github', requireProjectMember, githubController.listRepos);
projectRoutes.get(
  '/:projectId/github/issues',
  withRole('admin'),
  githubRateLimit,
  githubController.previewIssues,
);
projectRoutes.post(
  '/:projectId/github/import',
  withRole('admin'),
  githubRateLimit,
  githubController.importIssues,
);
projectRoutes.post(
  '/:projectId/github/sync',
  requireProjectMember,
  requireActiveProject,
  githubController.syncProject,
);
projectRoutes.delete(
  '/:projectId/github/repos/:repoId',
  withRole('admin'),
  githubController.removeRepo,
);
