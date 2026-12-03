import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateEssay } from './server/evaluateCore.js';
import { startReading, submitReading } from './server/reading/readingCore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/evaluate', async (req: Request, res: Response) => {
    const { status, body } = await evaluateEssay(req.body);
    res.status(status).json(body);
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

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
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
