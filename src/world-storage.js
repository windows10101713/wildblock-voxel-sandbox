import { randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

const WORLD_ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;
const MAX_WORLD_BYTES = 12 * 1024 * 1024;

function worldPath(directory, id) {
  return WORLD_ID_PATTERN.test(id) ? path.join(directory, `${id}.json`) : null;
}

function reportError(response, message, error) {
  console.error(`${message}:`, error);
  response.status(500).json({ error: `${message}: ${error.message}` });
}

export function registerWorldStorageRoutes(app, directory) {
  app.use('/api/worlds', (_request, response, next) => {
    response.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/worlds', async (_request, response) => {
    try {
      await mkdir(directory, { recursive: true });
      const entries = await readdir(directory, { withFileTypes: true });
      const worlds = [];
      for (const entry of entries) {
        if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
        const id = entry.name.slice(0, -5);
        const file = worldPath(directory, id);
        if (!file) continue;
        const world = JSON.parse(await readFile(file, 'utf8'));
        if (!world || world.id !== id || typeof world.name !== 'string') {
          throw new TypeError(`Saved world "${entry.name}" has invalid metadata.`);
        }
        worlds.push(world);
      }
      response.json(worlds);
    } catch (error) {
      reportError(response, 'Could not load saved worlds', error);
    }
  });

  app.put('/api/worlds/:id', async (request, response) => {
    const file = worldPath(directory, request.params.id);
    const world = request.body;
    if (!file || !world || world.id !== request.params.id || typeof world.name !== 'string') {
      response.status(400).json({ error: 'Invalid saved world.' });
      return;
    }

    let serialized;
    try {
      serialized = JSON.stringify(world);
    } catch (error) {
      response.status(400).json({ error: `Could not encode world data: ${error.message}` });
      return;
    }
    if (Buffer.byteLength(serialized) > MAX_WORLD_BYTES) {
      response.status(413).json({ error: 'World data exceeds the 12 MB save limit.' });
      return;
    }

    const temporaryFile = path.join(directory, `${request.params.id}.${randomUUID()}.tmp`);
    try {
      await mkdir(directory, { recursive: true });
      await writeFile(temporaryFile, serialized, { flag: 'wx' });
      await rename(temporaryFile, file);
      response.sendStatus(204);
    } catch (error) {
      try {
        await unlink(temporaryFile);
      } catch (cleanupError) {
        if (cleanupError.code !== 'ENOENT') console.error('Could not remove temporary world file:', cleanupError);
      }
      reportError(response, 'Could not save world to disk', error);
    }
  });

  app.delete('/api/worlds/:id', async (request, response) => {
    const file = worldPath(directory, request.params.id);
    if (!file) {
      response.status(400).json({ error: 'Invalid world ID.' });
      return;
    }
    try {
      await unlink(file);
      response.sendStatus(204);
    } catch (error) {
      if (error.code === 'ENOENT') {
        response.sendStatus(204);
        return;
      }
      reportError(response, 'Could not delete saved world', error);
    }
  });
}
