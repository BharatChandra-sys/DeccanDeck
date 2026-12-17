import { Router } from 'express';
import { getCurrentUser, login, logout, register } from '../controllers/authController.js';
import { loginRateLimit, registerRateLimit } from '../middleware/authRateLimit.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const authRoutes = Router();

authRoutes.post('/register', registerRateLimit, register);
authRoutes.post('/login', loginRateLimit, login);
authRoutes.post('/logout', logout);
authRoutes.get('/me', requireAuth, getCurrentUser);
