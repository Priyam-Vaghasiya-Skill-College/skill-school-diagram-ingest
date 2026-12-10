import serverless from 'serverless-http';
import express from 'express';
import { apiRouter } from '../../server/api.ts';

const app = express();
app.use(express.json());

// Resilient mounting: handle both /api/* and direct /* paths in Netlify functions
app.use('/api', apiRouter);
app.use(apiRouter);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'Skill School Netlify Serverless API' });
});

export const handler = serverless(app);
