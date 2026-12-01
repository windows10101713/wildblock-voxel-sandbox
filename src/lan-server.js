import { randomBytes, randomUUID } from 'node:crypto';
import os from 'node:os';

const ROOM_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const WORLD_RADII = new Set([80, 96, 112, 128, 160]);
const BLOCKS = new Set([
  'grass', 'dirt', 'stone', 'cobble', 'gravel', 'sand', 'clay', 'snow', 'wood', 'planks',
  'brick', 'glass', 'leaves', 'coal', 'copper', 'iron', 'gold', 'diamond', 'pineWood',
  'pineLeaves', 'obsidian', 'bedrock', 'water', 'lava', 'craftingTable', 'furnace', 'bed',
  'glassPane', 'door', 'doorTop', 'doorOpen', 'doorTopOpen', 'trapdoor', 'trapdoorOpen',
  'fence', 'fenceGate', 'fenceGateOpen', 'stairs', 'slab', 'torch'
]);
const rooms = new Map();
const MAX_PLAYERS = 8;
const MAX_WORLD_EDITS = 30000;

function createRoomCode() {
  let code = '';
  for (let index = 0; index < 6; index += 1) {
    code += ROOM_CODE_ALPHABET[randomBytes(1)[0] % ROOM_CODE_ALPHABET.length];
  }
  return code;
}

function getLanAddresses() {
  return Object.values(os.networkInterfaces()).flatMap((interfaces) =>
    (interfaces ?? [])
      .filter((entry) => entry.family === 'IPv4' && !entry.internal)
      .map((entry) => entry.address)
  );
}

function sanitizeWorld(world) {
  if (!world || !Number.isSafeInteger(world.seed) || !WORLD_RADII.has(world.radius) ||
    !['creative', 'survival'].includes(world.mode) ||
    !['peaceful', 'normal', 'hard'].includes(world.difficulty) ||
    !Number.isFinite(world.timeOfDay) ||
    !world.edits || typeof world.edits !== 'object' || Array.isArray(world.edits)) return null;
  const entries = Object.entries(world.edits);
  if (entries.length > MAX_WORLD_EDITS) return null;
  const edits = {};
  for (const [key, kind] of entries) {
    if (!/^-?\d+,-?\d+,-?\d+$/.test(key) || kind !== null && !BLOCKS.has(kind)) return null;
    const [x, y, z] = key.split(',').map(Number);
    if (Math.abs(x) >= world.radius || Math.abs(z) >= world.radius || y < 0 || y > 64) return null;
    edits[key] = kind;
  }
  const fluidLevels = {};
  if (world.fluidLevels && typeof world.fluidLevels === 'object' && !Array.isArray(world.fluidLevels)) {
    for (const [key, level] of Object.entries(world.fluidLevels)) {
      if (/^-?\d+,-?\d+,-?\d+$/.test(key) && Number.isSafeInteger(level) && level >= 0 && level <= 7) fluidLevels[key] = level;
    }
  }
  const radius = world.radius;
  const spawn = world.spawn && Number.isFinite(world.spawn.x) && Number.isFinite(world.spawn.z)
    ? { x: Math.max(-radius + 0.5, Math.min(radius - 0.5, world.spawn.x)), z: Math.max(-radius + 0.5, Math.min(radius - 0.5, world.spawn.z)) }
    : { x: 0.5, z: 0.5 };
  return {
    name: typeof world.name === 'string' ? world.name.slice(0, 32) : 'LAN World',
    seed: world.seed,
    radius: world.radius,
    mode: world.mode,
    difficulty: world.difficulty,
    timeOfDay: ((world.timeOfDay % 1) + 1) % 1,
    spawn,
    fluidLevels,
    edits
  };
}

function cleanName(value) {
  return String(value ?? 'Explorer').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 16) || 'Explorer';
}

function getRoom(request, response) {
  const code = String(request.params.code ?? '').toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    response.status(404).json({ error: 'Room not found. Ask the host for a new room code.' });
    return null;
  }
  room.lastActivity = Date.now();
  return room;
}

export function registerLanRoutes(app, port) {
  app.use('/api/lan', (_request, response, next) => {
    response.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.get('/api/lan/info', (_request, response) => {
    response.json({ port, addresses: getLanAddresses() });
  });
  app.post('/api/lan/rooms', (_request, response) => {
    if (rooms.size >= 24) {
      response.status(503).json({ error: 'The LAN server is full. Close an unused room and try again.' });
      return;
    }
    let code = createRoomCode();
    while (rooms.has(code)) code = createRoomCode();
    const room = {
      code,
      hostToken: randomBytes(24).toString('hex'),
      hostId: null,
      world: null,
      timeOfDay: 0.28,
      sequence: 0,
      events: [],
      editCount: 0,
      players: new Map(),
      lastActivity: Date.now()
    };
    rooms.set(code, room);
    response.status(201).json({ code, hostToken: room.hostToken, port, addresses: getLanAddresses() });
  });
  app.post('/api/lan/rooms/:code/join', (request, response) => {
    const room = getRoom(request, response);
    if (!room) return;
    const host = typeof request.body?.hostToken === 'string' && request.body.hostToken === room.hostToken;
    const resumeToken = typeof request.body?.resumeToken === 'string' ? request.body.resumeToken : null;
    let player = host && room.hostId
      ? room.players.get(room.hostId)
      : resumeToken ? [...room.players.values()].find((entry) => !entry.host && entry.resumeToken === resumeToken) : null;
    if (host && room.hostId && (!player || player.resumeToken !== resumeToken)) {
      response.status(409).json({ error: 'This room already has a host session.' });
      return;
    }
    if (!host && !room.world) {
      response.status(409).json({ error: 'The host has not started the room yet.' });
      return;
    }
    if (!player && room.players.size >= MAX_PLAYERS) {
      response.status(409).json({ error: `This room is full (${MAX_PLAYERS} players maximum).` });
      return;
    }
    let world = room.world;
    if (host && !player) {
      world = sanitizeWorld(request.body?.world);
      if (!world) {
        response.status(400).json({ error: 'The host world is invalid or too large to share.' });
        return;
      }
      room.world = world;
      room.editCount = Object.keys(world.edits).length;
      room.timeOfDay = world.timeOfDay;
    }
    if (player) {
      Object.assign(player, { name: cleanName(request.body?.name), lastSeen: Date.now() });
    } else {
      player = {
        id: randomUUID(),
        resumeToken: randomBytes(24).toString('hex'),
        name: cleanName(request.body?.name),
        host,
        x: world.spawn.x,
        y: 30,
        z: world.spawn.z,
        yaw: 0,
        lastSeen: Date.now()
      };
      room.players.set(player.id, player);
    }
    if (host) room.hostId = player.id;
    response.json({
      playerId: player.id,
      isHost: host,
      resumeToken: player.resumeToken,
      world,
      sequence: room.sequence,
      players: [...room.players.values()].filter((entry) => entry.id !== player.id).map(({ id: playerId, name, x, y, z, yaw }) => ({ id: playerId, name, x, y, z, yaw }))
    });
  });
  app.post('/api/lan/rooms/:code/sync', (request, response) => {
    const room = getRoom(request, response);
    if (!room) return;
    const body = request.body ?? {};
    const { playerId, since } = body;
    const player = room.players.get(playerId);
    if (!player) {
      response.status(401).json({ error: 'Player session expired. Rejoin the room.' });
      return;
    }
    const position = body.position;
    if (!position || ![position.x, position.y, position.z, position.yaw].every(Number.isFinite) ||
      Math.abs(position.x) > room.world.radius + 16 || Math.abs(position.z) > room.world.radius + 16 ||
      position.y < -16 || position.y > 128) {
      response.status(400).json({ error: 'Invalid player position.' });
      return;
    }
    Object.assign(player, {
      x: position.x,
      y: position.y,
      z: position.z,
      yaw: position.yaw,
      lastSeen: Date.now()
    });
    const updates = Array.isArray(body.updates) ? body.updates.slice(0, 32) : [];
    for (const update of updates) {
      if (!update || typeof update !== 'object' ||
        !Number.isSafeInteger(update.x) || !Number.isSafeInteger(update.y) || !Number.isSafeInteger(update.z) ||
        Math.abs(update.x) >= room.world.radius || Math.abs(update.z) >= room.world.radius ||
        update.y < 0 || update.y > 64 || update.kind !== null && !BLOCKS.has(update.kind)) continue;
      const key = `${update.x},${update.y},${update.z}`;
      const newEdit = !Object.hasOwn(room.world.edits, key);
      if (newEdit && room.editCount >= MAX_WORLD_EDITS) continue;
      room.world.edits[key] = update.kind;
      if (newEdit) room.editCount += 1;
      let fluidLevel;
      if (update.kind === 'water' || update.kind === 'lava') {
        fluidLevel = Number.isSafeInteger(update.fluidLevel) && update.fluidLevel >= 0 && update.fluidLevel <= 4
          ? update.fluidLevel
          : 0;
        room.world.fluidLevels[key] = fluidLevel;
      } else {
        delete room.world.fluidLevels[key];
      }
      room.events.push({ sequence: ++room.sequence, type: 'block', x: update.x, y: update.y, z: update.z, kind: update.kind, fluidLevel, playerId });
    }
    if (player.host && Number.isFinite(body.timeOfDay)) {
      room.timeOfDay = ((body.timeOfDay % 1) + 1) % 1;
      room.world.timeOfDay = room.timeOfDay;
    }
    if (room.events.length > 512) room.events.splice(0, room.events.length - 512);
    const oldestSequence = room.events[0]?.sequence ?? room.sequence + 1;
    const shouldResync = Number.isSafeInteger(since) && since < oldestSequence - 1;
    const events = shouldResync ? [] : room.events.filter((event) => event.sequence > since);
    response.json({
      sequence: room.sequence,
      events,
      resync: shouldResync ? room.world : null,
      timeOfDay: room.timeOfDay,
      players: [...room.players.values()]
        .filter((entry) => entry.id !== playerId && Date.now() - entry.lastSeen < 5000)
        .map(({ id, name, x, y, z, yaw }) => ({ id, name, x, y, z, yaw }))
    });
  });
  app.post('/api/lan/rooms/:code/leave', (request, response) => {
    const room = getRoom(request, response);
    if (!room) return;
    if (request.body?.hostToken === room.hostToken) {
      rooms.delete(room.code);
      response.status(204).end();
      return;
    }
    const player = room.players.get(request.body?.playerId);
    if (!player) {
      response.status(204).end();
      return;
    }
    room.players.delete(player.id);
    if (player.host) {
      rooms.delete(room.code);
      response.status(204).end();
      return;
    }
    response.status(204).end();
  });
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms) {
      for (const [id, player] of room.players) {
        const reconnectGrace = player.host ? 120000 : 60000;
        if (now - player.lastSeen > reconnectGrace) {
          room.players.delete(id);
          if (player.host) rooms.delete(code);
        }
      }
      if (now - room.lastActivity > 10 * 60 * 1000) rooms.delete(code);
    }
  }, 30000);
  cleanup.unref();
}
