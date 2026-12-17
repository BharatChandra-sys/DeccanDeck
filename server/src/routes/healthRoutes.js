import { Router } from 'express';
import { getLiveness, getReadiness } from '../controllers/healthController.js';

export const healthRoutes = Router();

healthRoutes.get('/live', getLiveness);
healthRoutes.get('/ready', getReadiness);
