import { Router } from 'express';
import { getDashboard } from '../controllers/dashboardController.js';
import { requireProjectMember } from '../middleware/projectAccess.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const dashboardRoutes = Router();

dashboardRoutes.get('/:projectId', requireAuth, requireProjectMember, getDashboard);
