import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { apiRouter } from './routes/api.js';
import { aiRouter } from './routes/ai.js';
import { integrationsRouter } from './routes/integrations.js';
import { bucketRouter } from './routes/bucket.js';
import { roadmapRouter } from './routes/roadmap.js';
import { careerRouter } from './routes/career.js';
import { financeRouter } from './routes/finance.js';
import { travelRouter } from './routes/travel.js';
import { contentRouter } from './routes/content.js';
import { backupRouter } from './routes/backup.js';
import { dsaRouter } from './routes/dsa.js';
import { syncRouter } from './routes/sync.js';

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.clientOrigin, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '5mb' }));

// Ensure MongoDB connection is ready for serverless invocations
let dbInitPromise: Promise<boolean | void> | null = null;
app.use(async (_req, _res, next) => {
  if (!dbInitPromise) {
    dbInitPromise = connectDatabase().catch(() => {
      dbInitPromise = null;
    });
  }
  await dbInitPromise;
  next();
});

app.use('/api/v1', apiRouter);
app.use('/api/v1/ai', aiRouter);
app.use('/api/v1/integrations', integrationsRouter);
app.use('/api/v1/bucket', bucketRouter);
app.use('/api/v1/roadmap', roadmapRouter);
app.use('/api/v1/career', careerRouter);
app.use('/api/v1/finance', financeRouter);
app.use('/api/v1/travel', travelRouter);
app.use('/api/v1/content', contentRouter);
app.use('/api/v1/backup', backupRouter);
app.use('/api/v1/dsa', dsaRouter);
app.use('/api/v1/sync', syncRouter);
