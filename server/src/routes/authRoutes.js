import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { loginRateLimit, passwordRateLimit, registerRateLimit } from '../middleware/authRateLimit.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const authRoutes = Router();

authRoutes.post('/register', registerRateLimit, authController.register);
authRoutes.post('/login', loginRateLimit, authController.login);
authRoutes.post('/logout', authController.logout);
authRoutes.get('/me', requireAuth, authController.getCurrentUser);
authRoutes.patch('/me', requireAuth, authController.updateProfile);
authRoutes.post('/password', requireAuth, passwordRateLimit, authController.changePassword);
