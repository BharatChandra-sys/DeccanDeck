import { Router } from 'express';
import * as githubAccountController from '../controllers/githubAccountController.js';
import { githubSignInRateLimit } from '../middleware/authRateLimit.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const githubAccountRoutes = Router();

githubAccountRoutes.post('/start', githubSignInRateLimit, githubAccountController.startSignIn);
githubAccountRoutes.post(
  '/connect',
  requireAuth,
  githubSignInRateLimit,
  githubAccountController.startConnecting,
);
githubAccountRoutes.get('/callback', githubSignInRateLimit, githubAccountController.callback);
githubAccountRoutes.get('/', requireAuth, githubAccountController.getConnection);
githubAccountRoutes.delete('/', requireAuth, githubAccountController.disconnect);
