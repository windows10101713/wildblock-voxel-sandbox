import { createRequire } from 'node:module';
import { World, VERSION, SEA_LEVEL, WORLD_HEIGHT } from './world.js';

const require = createRequire(import.meta.url);
const mc = require('minecraft-protocol');

const config = {
  port: Number.parseInt(process.env.MC_PORT ?? '25565', 10),
  motd: process.env.MC_MOTD ?? '§aWildblock §71.8.8 server',
  maxPlayers: Number.parseInt(process.env.MC_MAX_PLAYERS ?? '20', 10),
  onlineMode: process.env.MC_ONLINE_MODE === 'true',
  gameMode: process.env.MC_GAMEMODE ?? 'survival',
  viewDistance: Math.min(10, Number.parseInt(process.env.MC_VIEW_DISTANCE ?? '6', 10)),
  seed: Number.parseInt(process.env.MC_SEED ?? '20240607', 10),
  worldFolder: process.env.MC_WORLD ?? 'world'
};

const world = new World({ folder: config.worldFolder, seed: config.seed });
const players = new Map();
const mobs = new Map();
let nextEntityId = 1;
let worldAge = 0n;
let timeOfDay = 1000n;

const server = mc.createServer({
  version: VERSION,
  'online-mode': config.onlineMode,
  port: config.port,
  host: '0.0.0.0',
  maxPlayers: config.maxPlayers,
  motd: config.motd,
  keepAlive: true
});

const angle = (degrees) => ((Math.floor((degrees / 360) * 256) % 256) + 256) % 256 << 24 >> 24;
const fixed = (value) => Math.floor(value * 32);
const validPosition = (x, y, z) => [x, y, z].every(Number.isFinite)
  && Math.abs(x) <= 30_000_000
  && Math.abs(z) <= 30_000_000
  && y >= -64
  && y < WORLD_HEIGHT;
const chat = (client, text) => client.write('chat', { message: JSON.stringify({ text }), position: 0 });
const broadcast = (text, except) => {
  for (const player of players.values()) if (player !== except) chat(player.client, text);
};
const others = (player) => [...players.values()].filter((other) => other !== player);
const chunkKey = (cx, cz) => `${cx},${cz}`;

function spawnFor(viewer, target) {
  viewer.client.write('named_entity_spawn', {
    entityId: target.id,
    playerUUID: target.client.uuid,
    x: fixed(target.x),
    y: fixed(target.y),
    z: fixed(target.z),
    yaw: angle(target.yaw),
    pitch: angle(target.pitch),
    currentItem: 0,
    metadata: []
  });
  viewer.client.write('entity_head_rotation', { entityId: target.id, headYaw: angle(target.yaw) });
}

function tabEntry(player) {
  return { uuid: player.client.uuid, name: player.name, properties: [], gamemode: player.gameMode, ping: 0 };
}

function inventoryPacket(player) {
  const slots = [...Array(9).fill({ blockId: -1 }), ...player.inventory.map((item) => item ?? { blockId: -1 })];
  player.client.write('window_items', { windowId: 0, items: slots });
  player.client.write('held_item_slot', { slot: player.selectedSlot });
}

function updateHealth(player) {
  player.client.write('update_health', {
    health: player.health,
    food: player.food,
    foodSaturation: player.saturation
  });
}

function giveItem(player, blockId, count = 1) {
  let remaining = count;
  for (const item of player.inventory) {
    if (!item || item.blockId !== blockId || item.itemDamage !== 0 || item.itemCount >= 64) continue;
    const added = Math.min(64 - item.itemCount, remaining);
    item.itemCount += added;
    remaining -= added;
    if (!remaining) break;
  }
  const selectedIndex = 27 + player.selectedSlot;
  const emptySlots = [selectedIndex, ...Array.from({ length: 36 }, (_, i) => i).filter((i) => i !== selectedIndex)];
  for (const i of emptySlots) {
    if (!remaining) break;
    if (player.inventory[i]) continue;
    const added = Math.min(64, remaining);
    player.inventory[i] = { blockId, itemCount: added, itemDamage: 0 };
    remaining -= added;
  }
  inventoryPacket(player);
  if (remaining) chat(player.client, '§cYour inventory is full.');
}

function consumeSelected(player, blockId) {
  const index = 27 + player.selectedSlot;
  const item = player.inventory[index];
  if (!item || item.blockId !== blockId || item.itemCount < 1) return false;
  item.itemCount -= 1;
  if (!item.itemCount) player.inventory[index] = null;
  inventoryPacket(player);
  return true;
}

function syncMob(mob, packetName, packet) {
  for (const player of players.values()) {
    if (player.loaded.has(chunkKey(Math.floor(mob.x) >> 4, Math.floor(mob.z) >> 4))) {
      player.client.write(packetName, packet);
    }
  }
}

function spawnZombie(x, z) {
  const mob = { id: nextEntityId++, type: 54, x: x + 0.5, y: world.surfaceY(x, z), z: z + 0.5, health: 20 };
  mobs.set(mob.id, mob);
  syncMob(mob, 'spawn_entity_living', {
    entityId: mob.id, type: mob.type, x: fixed(mob.x), y: fixed(mob.y), z: fixed(mob.z),
    yaw: 0, pitch: 0, headPitch: 0, velocity: { x: 0, y: 0, z: 0 }, metadata: []
  });
}

function damagePlayer(player, damage) {
  if (player.gameMode === 1 || player.health <= 0) return;
  player.health = Math.max(0, player.health - damage);
  updateHealth(player);
  if (player.health === 0) {
    chat(player.client, '§cYou died. Your items will be kept; respawn to return to the world.');
  }
}

function requestChunks(player) {
  const cx = Math.floor(player.x) >> 4;
  const cz = Math.floor(player.z) >> 4;
  const radius = config.viewDistance;
  const wanted = [];
  for (let dx = -radius; dx <= radius; dx += 1) {
    for (let dz = -radius; dz <= radius; dz += 1) {
      if (dx * dx + dz * dz > radius * radius + 1) continue;
      wanted.push({ x: cx + dx, z: cz + dz, d: dx * dx + dz * dz });
    }
  }
  wanted.sort((a, b) => a.d - b.d);
  const wantedKeys = new Set(wanted.map((c) => chunkKey(c.x, c.z)));
  for (const key of [...player.loaded]) {
    if (wantedKeys.has(key)) continue;
    const [x, z] = key.split(',').map(Number);
    player.client.write('map_chunk', { x, z, groundUp: true, bitMap: 0, chunkData: Buffer.alloc(0) });
    player.loaded.delete(key);
  }
  player.queue = wanted.filter((c) => !player.loaded.has(chunkKey(c.x, c.z)));
}

function pumpChunks(player) {
  for (let i = 0; i < 3 && player.queue.length; i += 1) {
    const { x, z } = player.queue.shift();
    const key = chunkKey(x, z);
    if (player.loaded.has(key)) continue;
    player.client.write('map_chunk', world.chunkPacket(x, z));
    player.loaded.add(key);
    if (!player.ready && player.loaded.has(chunkKey(Math.floor(player.x) >> 4, Math.floor(player.z) >> 4))) {
      player.ready = true;
      player.client.write('position', { x: player.x, y: player.y, z: player.z, yaw: 0, pitch: 0, flags: 0 });
    }
  }
}

function setBlock(x, y, z, stateId) {
  if (!world.setBlockState(x, y, z, stateId)) return;
  for (const player of players.values()) {
    if (player.loaded.has(chunkKey(x >> 4, z >> 4))) {
      player.client.write('block_change', { location: { x, y, z }, type: stateId });
    }
  }
}

const faceOffsets = [[0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [-1, 0, 0], [1, 0, 0]];

function handleCommand(player, text) {
  const [command, ...args] = text.slice(1).split(' ');
  if (command === 'help') {
    chat(player.client, '§eCommands: /help /spawn /tp <x> <y> <z> /time <day|night|ticks> /gamemode <survival|creative> /list');
  } else if (command === 'list') {
    chat(player.client, `§ePlayers (${players.size}): ${[...players.values()].map((p) => p.name).join(', ')}`);
  } else if (command === 'spawn') {
    teleport(player, 0.5, world.surfaceY(0, 0), 0.5);
  } else if (command === 'tp' && args.length === 3 && args.every((a) => Number.isFinite(Number(a)))) {
    if (!teleport(player, Number(args[0]), Number(args[1]), Number(args[2]))) {
      chat(player.client, '§cCoordinates are outside the world limits.');
    }
  } else if (command === 'time' && args[0]) {
    const requested = Number(args[0]);
    timeOfDay = args[0] === 'day' ? 1000n : args[0] === 'night' ? 13000n : BigInt(Number.isFinite(requested) ? Math.trunc(requested) : 0);
    chat(player.client, '§eTime set');
  } else if (command === 'gamemode' && ['survival', 'creative', '0', '1'].includes(args[0])) {
    player.gameMode = ['creative', '1'].includes(args[0]) ? 1 : 0;
    player.client.write('game_state_change', { reason: 'change_game_mode', gameMode: player.gameMode });
    player.client.write('abilities', {
      flags: player.gameMode === 1 ? 0x0d : 0,
      flyingSpeed: 0.05,
      walkingSpeed: 0.1
    });
    updateHealth(player);
    inventoryPacket(player);
    chat(player.client, `§eGamemode set to ${player.gameMode === 1 ? 'creative' : 'survival'}`);
  } else {
    chat(player.client, '§cUnknown command. Try /help');
  }
}

function teleport(player, x, y, z) {
  if (!validPosition(x, y, z)) return false;
  player.x = x;
  player.y = y;
  player.z = z;
  player.client.write('position', { x, y, z, yaw: player.yaw, pitch: player.pitch, flags: 0 });
  requestChunks(player);
  return true;
}

function broadcastMove(player) {
  for (const other of others(player)) {
    other.client.write('entity_teleport', {
      entityId: player.id,
      x: fixed(player.x),
      y: fixed(player.y),
      z: fixed(player.z),
      yaw: angle(player.yaw),
      pitch: angle(player.pitch),
      onGround: player.onGround
    });
    other.client.write('entity_head_rotation', { entityId: player.id, headYaw: angle(player.yaw) });
  }
}

server.on('login', (client) => {
  const name = client.username;
  if ([...players.values()].some((p) => p.name === name)) {
    client.end('A player with that name is already online');
    return;
  }
  const spawnY = world.surfaceY(0, 0);
  const player = {
    client, name, id: nextEntityId++, x: 0.5, y: spawnY, z: 0.5, yaw: 0, pitch: 0,
    onGround: true, loaded: new Set(), queue: [], ready: false,
    gameMode: config.gameMode === 'creative' ? 1 : 0,
    health: 20, food: 20, saturation: 5, inventory: Array(36).fill(null), selectedSlot: 0,
    lastHungerAt: Date.now(), lastRegenAt: Date.now()
  };
  players.set(client.uuid, player);

  client.write('login', {
    entityId: player.id, gameMode: player.gameMode, dimension: 0, difficulty: 1,
    maxPlayers: config.maxPlayers, levelType: 'default', reducedDebugInfo: false
  });
  client.write('spawn_position', { location: { x: 0, y: spawnY, z: 0 } });
  client.write('abilities', { flags: player.gameMode === 1 ? 0x0d : 0, flyingSpeed: 0.05, walkingSpeed: 0.1 });
  client.write('update_time', { age: worldAge, time: timeOfDay });
  updateHealth(player);
  inventoryPacket(player);
  client.write('player_info', { action: 'add_player', data: [...players.values()].map(tabEntry) });
  for (const other of others(player)) {
    other.client.write('player_info', { action: 'add_player', data: [tabEntry(player)] });
    spawnFor(other, player);
    spawnFor(player, other);
  }
  requestChunks(player);
  broadcast(`§e${name} joined the game`);
  chat(client, '§aWelcome to Wildblock! §7Type /help for commands.');
  console.log(`+ ${name} (${client.socket.remoteAddress})`);

  client.on('position', (p) => { moveTo(player, p.x, p.y, p.z, player.yaw, player.pitch, p.onGround); });
  client.on('look', (p) => { moveTo(player, player.x, player.y, player.z, p.yaw, p.pitch, p.onGround); });
  client.on('position_look', (p) => { moveTo(player, p.x, p.y, p.z, p.yaw, p.pitch, p.onGround); });
  client.on('flying', (p) => { player.onGround = p.onGround; });
  client.on('held_item_slot', ({ slotId }) => {
    if (slotId >= 0 && slotId <= 8) player.selectedSlot = slotId;
  });
  client.on('client_command', ({ payload }) => {
    if (payload !== 'perform_respawn' || player.health > 0) return;
    player.health = 20;
    player.food = 20;
    player.saturation = 5;
    client.write('respawn', { dimension: 0, difficulty: 1, gamemode: player.gameMode, levelType: 'default' });
    updateHealth(player);
    teleport(player, 0.5, world.surfaceY(0, 0), 0.5);
  });

  client.on('chat', ({ message }) => {
    if (message.startsWith('/')) return handleCommand(player, message);
    const line = `<${name}> ${message.slice(0, 256)}`;
    console.log(line);
    for (const p of players.values()) chat(p.client, line);
  });

  client.on('block_dig', ({ status, location }) => {
    if (status !== 2 || location.y < 1 || location.y >= 256) return;
    if (Math.hypot(player.x - (location.x + 0.5), player.y - (location.y + 0.5), player.z - (location.z + 0.5)) > 6) return;
    const stateId = world.getBlockState(location.x, location.y, location.z);
    const blockId = stateId >> 4;
    if (!blockId || blockId === 7 || [8, 9, 10, 11].includes(blockId)) return;
    if (player.gameMode === 0) {
      const dropId = blockId === 1 ? 4 : blockId === 2 ? 3 : blockId === 18 ? 6 : blockId;
      giveItem(player, dropId);
    }
    setBlock(location.x, location.y, location.z, 0);
  });

  client.on('block_place', ({ location, direction, heldItem }) => {
    if (direction < 0 || direction > 5 || !heldItem || heldItem.blockId <= 0 || heldItem.blockId >= 256 || ![0, 1, 2, 3, 4, 5, 6, 12, 13, 17, 18].includes(heldItem.blockId)) return;
    if (location.y < 0 || location.y >= WORLD_HEIGHT
      || Math.hypot(player.x - (location.x + 0.5), player.y - (location.y + 0.5), player.z - (location.z + 0.5)) > 6) return;
    const [dx, dy, dz] = faceOffsets[direction];
    const x = location.x + dx;
    const y = location.y + dy;
    const z = location.z + dz;
    if (y < 0 || y >= WORLD_HEIGHT || Math.abs(x) > 30_000_000 || Math.abs(z) > 30_000_000) return;
    const occupied = (world.getBlockState(x, y, z) >> 4) !== 0 && ![8, 9, 10, 11].includes(world.getBlockState(x, y, z) >> 4);
    const insidePlayer = Math.abs(player.x - (x + 0.5)) < 0.8 && Math.abs(player.z - (z + 0.5)) < 0.8 && y >= Math.floor(player.y) - 0 && y <= Math.floor(player.y) + 1;
    if (occupied || insidePlayer) {
      client.write('block_change', { location: { x, y, z }, type: world.getBlockState(x, y, z) });
      return;
    }
    if (player.gameMode === 0 && !consumeSelected(player, heldItem.blockId)) return;
    setBlock(x, y, z, (heldItem.blockId << 4) | (heldItem.itemDamage & 15));
  });

  client.on('use_entity', ({ target, mouse }) => {
    if (mouse !== 1 || player.gameMode !== 0) return;
    const mob = mobs.get(target);
    if (!mob || Math.hypot(player.x - mob.x, player.y - mob.y, player.z - mob.z) > 5) return;
    mob.health -= 4;
    if (mob.health > 0) return;
    mobs.delete(mob.id);
    syncMob(mob, 'entity_status', { entityId: mob.id, entityStatus: 3 });
    syncMob(mob, 'entity_destroy', { entityIds: [mob.id] });
    giveItem(player, 367);
  });

  client.on('arm_animation', () => {
    for (const other of others(player)) other.client.write('animation', { entityId: player.id, animation: 0 });
  });

  client.on('end', () => {
    if (!players.delete(client.uuid)) return;
    for (const other of players.values()) {
      other.client.write('entity_destroy', { entityIds: [player.id] });
      other.client.write('player_info', { action: 'remove_player', data: [{ uuid: client.uuid }] });
    }
    broadcast(`§e${name} left the game`);
    console.log(`- ${name}`);
  });
  client.on('error', (error) => console.log(`! ${name}: ${error.message}`));
});

function moveTo(player, x, y, z, yaw, pitch, onGround) {
  if (!validPosition(x, y, z) || ![yaw, pitch].every(Number.isFinite)) return;
  const previousChunk = `${Math.floor(player.x) >> 4},${Math.floor(player.z) >> 4}`;
  Object.assign(player, { x, y, z, yaw, pitch, onGround });
  if (`${Math.floor(x) >> 4},${Math.floor(z) >> 4}` !== previousChunk) requestChunks(player);
  broadcastMove(player);
}

setInterval(() => {
  for (const player of players.values()) pumpChunks(player);
}, 20);

setInterval(() => {
  worldAge += 20n;
  timeOfDay = (timeOfDay + 20n) % 24000n;
  for (const player of players.values()) player.client.write('update_time', { age: worldAge, time: timeOfDay });
}, 1000);

setInterval(() => {
  const now = Date.now();
  for (const player of players.values()) {
    if (player.gameMode === 1 || player.health <= 0) continue;
    if (player.food > 0 && now - player.lastHungerAt >= 60000) {
      player.food = Math.max(0, player.food - 1);
      player.lastHungerAt = now;
      updateHealth(player);
    }
    if (player.food >= 18 && player.health < 20 && now - player.lastRegenAt >= 4000) {
      player.health = Math.min(20, player.health + 1);
      player.food = Math.max(0, player.food - 1);
      player.lastRegenAt = now;
      updateHealth(player);
    } else if (player.food === 0 && now - player.lastRegenAt >= 4000) {
      damagePlayer(player, 1);
      player.lastRegenAt = now;
    }
  }

  const night = timeOfDay >= 13000n && timeOfDay < 23000n;
  if (night && mobs.size < 8 && Math.random() < 0.35) {
    const activePlayers = [...players.values()].filter((player) => player.gameMode === 0 && player.health > 0);
    if (activePlayers.length) {
      const target = activePlayers[Math.floor(Math.random() * activePlayers.length)];
      const angle = Math.random() * Math.PI * 2;
      const distance = 10 + Math.random() * 8;
      const x = Math.floor(target.x + Math.cos(angle) * distance);
      const z = Math.floor(target.z + Math.sin(angle) * distance);
      spawnZombie(x, z);
    }
  }
  for (const mob of mobs.values()) {
    const target = [...players.values()]
      .filter((player) => player.gameMode === 0 && player.health > 0)
      .sort((a, b) => Math.hypot(a.x - mob.x, a.z - mob.z) - Math.hypot(b.x - mob.x, b.z - mob.z))[0];
    if (!target || Math.hypot(target.x - mob.x, target.z - mob.z) > 24) continue;
    const distance = Math.hypot(target.x - mob.x, target.z - mob.z);
    if (distance <= 1.8) {
      damagePlayer(target, 2);
      continue;
    }
    const step = Math.min(0.35, (distance - 1.2) / distance);
    mob.x += ((target.x - mob.x) / distance) * step;
    mob.z += ((target.z - mob.z) / distance) * step;
    mob.y = world.surfaceY(Math.floor(mob.x), Math.floor(mob.z));
    syncMob(mob, 'entity_teleport', {
      entityId: mob.id, x: fixed(mob.x), y: fixed(mob.y), z: fixed(mob.z),
      yaw: angle(Math.atan2(target.z - mob.z, target.x - mob.x) * 180 / Math.PI), pitch: 0, onGround: true
    });
  }
}, 1000);

setInterval(() => world.save(), 30000);
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    world.save();
    process.exit(0);
  });
}

server.on('listening', () => {
  console.log(`Wildblock Minecraft ${VERSION} server on :${config.port} (online-mode=${config.onlineMode}, sea=${SEA_LEVEL})`);
});
server.on('error', (error) => console.log(`server error: ${error.message}`));
