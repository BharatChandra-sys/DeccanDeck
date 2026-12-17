import { Router } from 'express';
import * as commentController from '../controllers/commentController.js';
import * as issueController from '../controllers/issueController.js';
import { requireIssueMember } from '../middleware/issueAccess.js';
import { requireActiveProject, requireProjectOwner } from '../middleware/projectAccess.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const issueRoutes = Router();

const memberOfActiveProject = [requireIssueMember, requireActiveProject];

issueRoutes.use(requireAuth);

issueRoutes.get('/:issueId', requireIssueMember, issueController.getIssue);
issueRoutes.patch('/:issueId', memberOfActiveProject, issueController.updateIssue);
issueRoutes.post('/:issueId/transitions', memberOfActiveProject, issueController.transitionIssue);
issueRoutes.post(
  '/:issueId/archive',
  memberOfActiveProject,
  requireProjectOwner,
  issueController.archiveIssue,
);
issueRoutes.get('/:issueId/activity', requireIssueMember, issueController.listActivity);
issueRoutes.post('/:issueId/comments', memberOfActiveProject, commentController.createComment);
issueRoutes.get('/:issueId/comments', requireIssueMember, commentController.listComments);
