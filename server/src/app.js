import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requestContext } from './middleware/requestContext.js';
import { requireDatabase } from './middleware/requireDatabase.js';
import { healthRoutes } from './routes/healthRoutes.js';

export const app = express();

app.set('trust proxy', env.TRUST_PROXY_HOPS);

app.use(requestContext);
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true, exposedHeaders: ['X-Request-Id'] }));
app.use(express.json({ limit: '100kb' }));

app.use('/health', healthRoutes);

app.use('/api', requireDatabase);

app.use(notFoundHandler);
app.use(errorHandler);
