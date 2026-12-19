import { Router } from 'express';
import { getAbout } from '../controllers/healthController.js';

export const aboutRoutes = Router();

aboutRoutes.get('/', getAbout);
