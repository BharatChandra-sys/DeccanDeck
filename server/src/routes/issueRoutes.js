import { Router } from 'express';
import * as commentController from '../controllers/commentController.js';
import * as issueController from '../controllers/issueController.js';
import { requireIssueMember } from '../middleware/issueAccess.js';
import { requireActiveProject, requireRole } from '../middleware/projectAccess.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const issueRoutes = Router();

const canWork = [requireIssueMember, requireRole('member'), requireActiveProject];

issueRoutes.use(requireAuth);

issueRoutes.get('/:issueId', requireIssueMember, issueController.getIssue);
issueRoutes.patch('/:issueId', canWork, issueController.updateIssue);
issueRoutes.post('/:issueId/transitions', canWork, issueController.transitionIssue);
issueRoutes.post(
  '/:issueId/archive',
  canWork,
  requireRole('admin'),
  issueController.archiveIssue,
);
issueRoutes.get('/:issueId/activity', requireIssueMember, issueController.listActivity);
issueRoutes.post('/:issueId/comments', canWork, commentController.createComment);
issueRoutes.get('/:issueId/comments', requireIssueMember, commentController.listComments);
