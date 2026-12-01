import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import {
  handleHealth,
  handleLeadsNotify,
  handlePipedriveSendLead,
  handlePipedriveTest,
  handleSaveSecrets,
  handleSecretsStatus,
} from './server/handlers.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (req, res) => {
    void handleHealth(req, res);
  });

  app.get('/api/admin/secrets-status', (req, res) => {
    void handleSecretsStatus(req, res);
  });

  app.post('/api/admin/secrets', (req, res) => {
    void handleSaveSecrets(req, res);
  });

  app.post('/api/leads/notify', (req, res) => {
    void handleLeadsNotify(req, res);
  });

  app.post('/api/pipedrive/test', (req, res) => {
    void handlePipedriveTest(req, res);
  });

  app.post('/api/pipedrive/send-lead', (req, res) => {
    void handlePipedriveSendLead(req, res);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Reclaim Housing Disrepair server listening on port ${port}`);
  });
}

startServer();
