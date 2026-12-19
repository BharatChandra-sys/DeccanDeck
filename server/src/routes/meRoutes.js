import { Router } from 'express';
import * as meController from '../controllers/meController.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const meRoutes = Router();

meRoutes.use(requireAuth);

meRoutes.get('/summary', meController.getSummary);
meRoutes.get('/issues', meController.listIssues);
meRoutes.get('/search', meController.search);
meRoutes.get('/notifications', meController.listNotifications);
meRoutes.post('/notifications/read', meController.markAsRead);
