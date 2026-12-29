import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateEssay } from './server/evaluateCore.js';
import { submitFeedback } from './server/feedbackCore.js';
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
import { checkEndpointRateLimit, normalizeIpValue } from './server/httpUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void> | void,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function getExpressClientIp(req: Request): string {
  // Always rely on Express's resolved req.ip (respects trust proxy) — never raw spoofable headers
  return normalizeIpValue(req.ip);
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline security headers
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=(self)');
    next();
  });

  app.use(express.json({ limit: '128kb' }));

  app.post(
    '/api/evaluate',
    asyncHandler(async (req: Request, res: Response) => {
      const clientIp = getExpressClientIp(req);
      const clientId =
        typeof req.headers['x-client-id'] === 'string' ? req.headers['x-client-id'] : undefined;
      const { status, body } = await evaluateEssay(req.body, { clientIp, clientId });
      res.set('Cache-Control', 'no-store').status(status).json(body);
    }),
  );

  app.post(
    '/api/feedback',
    asyncHandler(async (req: Request, res: Response) => {
      const clientIp = getExpressClientIp(req);
      const clientId =
        typeof req.headers['x-client-id'] === 'string' ? req.headers['x-client-id'] : undefined;
      const { status, body } = await submitFeedback(req.body, { clientIp, clientId });
      res.set('Cache-Control', 'no-store').status(status).json(body);
    }),
  );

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

  app.post(
    '/api/mock-reading/submit',
    asyncHandler(async (req: Request, res: Response) => {
      const rl = await checkEndpointRateLimit({
        namespace: 'reading-submit',
        key: getExpressClientIp(req),
        limit: 400,
        windowSec: 15 * 60,
      });
      if (!rl.allowed) {
        res
          .set('Cache-Control', 'no-store')
          .status(rl.status ?? 429)
          .json({ error: 'Слишком много отправок Reading. Попробуйте чуть позже.' });
        return;
      }
      const { status, body } = submitMockReading(req.body);
      res.set('Cache-Control', 'no-store').status(status).json(body);
    }),
  );

  app.get('/api/listening/start', (req: Request, res: Response) => {
    const mode = typeof req.query.mode === 'string' ? req.query.mode : null;
    const variantId = typeof req.query.variantId === 'string' ? req.query.variantId : null;
    const excludeId = typeof req.query.excludeId === 'string' ? req.query.excludeId : null;
    const authHeader =
      typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
    const { status, body } = startListening(mode, variantId, excludeId, authHeader);
    res.set('Cache-Control', 'no-store').status(status).json(body);
  });

  app.post(
    '/api/listening/submit',
    asyncHandler(async (req: Request, res: Response) => {
      const rl = await checkEndpointRateLimit({
        namespace: 'listening-submit',
        key: getExpressClientIp(req),
        limit: 400,
        windowSec: 15 * 60,
      });
      if (!rl.allowed) {
        res
          .set('Cache-Control', 'no-store')
          .status(rl.status ?? 429)
          .json({ error: 'Слишком много отправок Listening. Попробуйте чуть позже.' });
        return;
      }
      const { status, body } = submitListening(req.body);
      res.set('Cache-Control', 'no-store').status(status).json(body);
    }),
  );

  app.get(
    '/api/sessions',
    asyncHandler(async (req: Request, res: Response) => {
      const action = typeof req.query.action === 'string' ? req.query.action : null;
      const code = typeof req.query.code === 'string' ? req.query.code : null;
      const authHeader =
        typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
      const clientIp = getExpressClientIp(req);
      const { status, body } = await handleSessionsGet({ action, code }, authHeader, { clientIp });
      res.set('Cache-Control', 'no-store').status(status).json(body);
    }),
  );

  app.post(
    '/api/sessions',
    asyncHandler(async (req: Request, res: Response) => {
      const authHeader =
        typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
      const clientIp = getExpressClientIp(req);
      const { status, body } = await handleSessionsPost(req.body, authHeader, { clientIp });
      res.set('Cache-Control', 'no-store').status(status).json(body);
    }),
  );

  app.get(
    '/api/results',
    asyncHandler(async (req: Request, res: Response) => {
      const sessionCode =
        typeof req.query.sessionCode === 'string' ? req.query.sessionCode : null;
      const authHeader =
        typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
      const { status, body } = await handleResultsGet({ sessionCode }, authHeader);
      res.set('Cache-Control', 'no-store').status(status).json(body);
    }),
  );

  app.post(
    '/api/results',
    asyncHandler(async (req: Request, res: Response) => {
      const clientIp = getExpressClientIp(req);
      const { status, body } = await handleResultsPost(req.body, { clientIp });
      res.set('Cache-Control', 'no-store').status(status).json(body);
    }),
  );

  app.delete(
    '/api/results',
    asyncHandler(async (req: Request, res: Response) => {
      const id = typeof req.query.id === 'string' ? req.query.id : null;
      const sessionCode =
        typeof req.query.sessionCode === 'string' ? req.query.sessionCode : null;
      const authHeader =
        typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
      const { status, body } = await handleResultsDelete({ id, sessionCode }, authHeader);
      res.set('Cache-Control', 'no-store').status(status).json(body);
    }),
  );

  app.get(
    '/api/progress',
    asyncHandler(async (req: Request, res: Response) => {
      const sessionCode =
        typeof req.query.sessionCode === 'string' ? req.query.sessionCode : null;
      const authHeader =
        typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
      const { status, body } = await handleProgressGet({ sessionCode }, authHeader);
      res.set('Cache-Control', 'no-store').status(status).json(body);
    }),
  );

  app.post(
    '/api/progress',
    asyncHandler(async (req: Request, res: Response) => {
      const clientIp = getExpressClientIp(req);
      const { status, body } = await handleProgressPost(req.body, { clientIp });
      res.set('Cache-Control', 'no-store').status(status).json(body);
    }),
  );

  app.get(
    '/api/developer',
    asyncHandler(async (req: Request, res: Response) => {
      const action = typeof req.query.action === 'string' ? req.query.action : null;
      const authHeader =
        typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
      const { status, body } = await handleDeveloperGet({ action }, authHeader);
      res.set('Cache-Control', 'no-store').status(status).json(body);
    }),
  );

  app.delete(
    '/api/developer',
    asyncHandler(async (req: Request, res: Response) => {
      const action = typeof req.query.action === 'string' ? req.query.action : null;
      const authHeader =
        typeof req.headers.authorization === 'string' ? req.headers.authorization : null;
      const { status, body } = await handleDeveloperDelete({ action }, authHeader);
      res.set('Cache-Control', 'no-store').status(status).json(body);
    }),
  );

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.set('Cache-Control', 'no-store').status(404).json({ error: 'API endpoint не найден.' });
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
    // Express 4 SPA wildcard (Express 5 "/{*splat}" fails in path-to-regexp 0.1.x)
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Centralized Express error handler (handles malformed JSON SyntaxError & unhandled async errors)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const typed = err as { type?: string; status?: number; message?: string } | null;
    if (typed?.type === 'entity.too.large' || typed?.status === 413) {
      res.status(413).json({ error: 'Слишком большой размер запроса.' });
      return;
    }
    if (err instanceof SyntaxError && typed?.status === 400) {
      res.status(400).json({ error: 'Некорректный JSON в запросе.' });
      return;
    }
    console.error('[server] Unhandled error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Внутренняя ошибка сервера.' });
    }
  });

  app.listen(PORT, HOST, () => {
    console.log(`IELTS Studio server listening on http://${HOST}:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
