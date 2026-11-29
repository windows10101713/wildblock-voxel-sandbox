import express from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const app = express();
const isDevelopment = process.argv.includes('--dev');
const port = Number.parseInt(process.env.PORT ?? '3000', 10);
let ready = isDevelopment;

app.disable('x-powered-by');
app.use((_request, response, next) => {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (_request.method === 'OPTIONS') return response.sendStatus(204);
  next();
});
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
