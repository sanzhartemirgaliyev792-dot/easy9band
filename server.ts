import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateEssay } from './server/evaluateCore.js';
import { submitFeedback } from './server/feedbackCore.js';
import { startReading, submitReading } from './server/reading/readingCore.js';
import { startMockReading, submitMockReading } from './server/reading/mockReadingCore.js';
import { startListening, submitListening } from './server/listening/listeningCore.js';
import {
  handleResultsDelete,
  handleResultsGet,
  handleResultsPost,
  handleSessionsGet,
  handleSessionsPost,
} from './server/schoolCore.js';
import { handleProgressGet, handleProgressPost } from './server/liveProgressCore.js';
import { handleDeveloperDelete, handleDeveloperGet } from './server/developerCore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/evaluate', async (req: Request, res: Response) => {
    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for']
        : req.ip) ?? 'unknown';
    const clientId =
      typeof req.headers['x-client-id'] === 'string' ? req.headers['x-client-id'] : undefined;
    const { status, body } = await evaluateEssay(req.body, { clientIp, clientId });
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.post('/api/feedback', async (req: Request, res: Response) => {
    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for']
        : req.ip) ?? 'unknown';
    const clientId =
      typeof req.headers['x-client-id'] === 'string' ? req.headers['x-client-id'] : undefined;
    const { status, body } = await submitFeedback(req.body, { clientIp, clientId });
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.get('/api/reading/start', (req: Request, res: Response) => {
    const lastId = typeof req.query.lastId === 'string' ? req.query.lastId : null;
    const { status, body } = startReading(lastId);
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.post('/api/reading/submit', (req: Request, res: Response) => {
    const { status, body } = submitReading(req.body);
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.get('/api/mock-reading/start', (req: Request, res: Response) => {
    const excludeId = typeof req.query.excludeId === 'string' ? req.query.excludeId : null;
    const variantId = typeof req.query.variantId === 'string' ? req.query.variantId : null;
    const seenRaw = typeof req.query.seen === 'string' ? req.query.seen : '';
    const seenIds = seenRaw ? seenRaw.split(',').map((s) => s.trim()).filter(Boolean) : [];
    const partIndexRaw = typeof req.query.partIndex === 'string' ? req.query.partIndex : null;
    const partIndex =
      partIndexRaw !== null && partIndexRaw !== '' && Number.isInteger(Number(partIndexRaw))
        ? Number(partIndexRaw)
        : null;
    const authHeader =
      typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
    const { status, body } = startMockReading(excludeId, variantId, seenIds, authHeader, partIndex);
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.post('/api/mock-reading/submit', (req: Request, res: Response) => {
    const { status, body } = submitMockReading(req.body);
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.get('/api/listening/start', (req: Request, res: Response) => {
    const mode = typeof req.query.mode === 'string' ? req.query.mode : null;
    const variantId = typeof req.query.variantId === 'string' ? req.query.variantId : null;
    const excludeId = typeof req.query.excludeId === 'string' ? req.query.excludeId : null;
    const authHeader =
      typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
    const { status, body } = startListening(mode, variantId, excludeId, authHeader);
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.post('/api/listening/submit', (req: Request, res: Response) => {
    const { status, body } = submitListening(req.body);
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.get('/api/sessions', async (req: Request, res: Response) => {
    const action = typeof req.query.action === 'string' ? req.query.action : null;
    const code = typeof req.query.code === 'string' ? req.query.code : null;
    const authHeader =
      typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
    const { status, body } = await handleSessionsGet({ action, code }, authHeader);
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.post('/api/sessions', async (req: Request, res: Response) => {
    const authHeader =
      typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for']
        : req.ip) ?? 'unknown';
    const { status, body } = await handleSessionsPost(req.body, authHeader, { clientIp });
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.get('/api/results', async (req: Request, res: Response) => {
    const sessionCode =
      typeof req.query.sessionCode === 'string' ? req.query.sessionCode : null;
    const authHeader =
      typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
    const { status, body } = await handleResultsGet({ sessionCode }, authHeader);
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.post('/api/results', async (req: Request, res: Response) => {
    const { status, body } = await handleResultsPost(req.body);
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.delete('/api/results', async (req: Request, res: Response) => {
    const id = typeof req.query.id === 'string' ? req.query.id : null;
    const sessionCode =
      typeof req.query.sessionCode === 'string' ? req.query.sessionCode : null;
    const authHeader =
      typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
    const { status, body } = await handleResultsDelete({ id, sessionCode }, authHeader);
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.get('/api/progress', async (req: Request, res: Response) => {
    const sessionCode =
      typeof req.query.sessionCode === 'string' ? req.query.sessionCode : null;
    const authHeader =
      typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
    const { status, body } = await handleProgressGet({ sessionCode }, authHeader);
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.post('/api/progress', async (req: Request, res: Response) => {
    const { status, body } = await handleProgressPost(req.body);
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.get('/api/developer', async (req: Request, res: Response) => {
    const action = typeof req.query.action === 'string' ? req.query.action : null;
    const authHeader =
      typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
    const { status, body } = await handleDeveloperGet({ action }, authHeader);
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.delete('/api/developer', async (req: Request, res: Response) => {
    const action = typeof req.query.action === 'string' ? req.query.action : null;
    const authHeader =
      typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
    const { status, body } = await handleDeveloperDelete({ action }, authHeader);
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use('/mock', express.static(path.resolve(__dirname, 'public', 'mock')));
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IELTS Studio server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
