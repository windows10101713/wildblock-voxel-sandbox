import express from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { registerLanRoutes } from './lan-server.js';
import { registerWorldStorageRoutes } from './world-storage.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const app = express();
const isDevelopment = process.argv.includes('--dev');
const port = Number.parseInt(process.env.PORT ?? '3000', 10);
let ready = isDevelopment;

app.disable('x-powered-by');
app.use(express.json({ limit: '16mb' }));
app.use('/api/worlds', (request, response, next) => {
  const origin = request.get('origin');
  if (origin) {
    try {
      if (new URL(origin).host !== request.get('host')) {
        response.status(403).json({ error: 'World storage only accepts same-origin requests.' });
        return;
      }
    } catch {
      response.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
  }
  next();
});
app.use((_request, response, next) => {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS, POST, PUT, DELETE');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (_request.method === 'OPTIONS') return response.sendStatus(204);
  next();
});
registerLanRoutes(app, port);
registerWorldStorageRoutes(app, path.join(root, 'saved-worlds'));
app.get('/healthz', (_request, response) => {
  response.status(200).json({ status: 'ok' });
});
app.get('/readyz', (_request, response) => {
  response.status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'starting' });
});

if (isDevelopment) {
  const { createServer } = await import('vite');
  const vite = await createServer({ configFile: path.join(root, 'vite.config.js'), server: { middlewareMode: true } });
  app.use(vite.middlewares);
} else {
  const dist = path.join(root, 'dist');
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  app.get('*path', (_request, response) => response.sendFile(path.join(dist, 'index.html')));
  ready = existsSync(path.join(dist, 'index.html'));
}

app.listen(port, '0.0.0.0', () => {
  console.log(`Wildblock listening on 0.0.0.0:${port}${isDevelopment ? ' (development)' : ''}`);
});
