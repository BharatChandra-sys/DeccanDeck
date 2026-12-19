import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { apiRateLimit } from './middleware/apiRateLimit.js';
import { csrfProtection } from './middleware/csrfProtection.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requestContext } from './middleware/requestContext.js';
import { requireDatabase } from './middleware/requireDatabase.js';
import { serveClient } from './middleware/serveClient.js';
import { aboutRoutes } from './routes/aboutRoutes.js';
import { authRoutes } from './routes/authRoutes.js';
import { dashboardRoutes } from './routes/dashboardRoutes.js';
import { githubAccountRoutes } from './routes/githubAccountRoutes.js';
import { healthRoutes } from './routes/healthRoutes.js';
import { issueRoutes } from './routes/issueRoutes.js';
import { meRoutes } from './routes/meRoutes.js';
import { inviteRoutes, organisationRoutes } from './routes/organisationRoutes.js';
import { projectRoutes } from './routes/projectRoutes.js';

export const app = express();

app.set('trust proxy', env.TRUST_PROXY_HOPS);

app.use(requestContext);
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true, exposedHeaders: ['X-Request-Id'] }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.use('/health', healthRoutes);

app.use('/api/about', aboutRoutes);
app.use('/api', apiRateLimit, csrfProtection, requireDatabase);
app.use('/api/auth/github', githubAccountRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/issues', issueRoutes);
app.use('/api/me', meRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/organisations', organisationRoutes);
app.use('/api/invites', inviteRoutes);

const clientFiles = fileURLToPath(new URL('../../client/dist', import.meta.url));
if (env.NODE_ENV === 'production' && existsSync(clientFiles)) app.use(serveClient(clientFiles));

app.use(notFoundHandler);
app.use(errorHandler);
