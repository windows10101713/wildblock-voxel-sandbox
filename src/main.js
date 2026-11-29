import * as THREE from 'three';
import './style.css';

const gameRoot = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb9e0e9);
scene.fog = new THREE.Fog(0xb9e0e9, 28, 76);

const camera = new THREE.PerspectiveCamera(74, window.innerWidth / window.innerHeight, 0.1, 220);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
gameRoot.appendChild(renderer.domElement);

const hemisphereLight = new THREE.HemisphereLight(0xdff4ff, 0x70834e, 2.15);
scene.add(hemisphereLight);
const sun = new THREE.DirectionalLight(0xffedcf, 2.6);
sun.position.set(-35, 55, 24);
scene.add(sun);

const blockKinds = ['grass', 'dirt', 'stone', 'cobble', 'gravel', 'sand', 'clay', 'snow', 'wood', 'planks', 'brick', 'glass', 'leaves', 'coal', 'iron', 'gold', 'diamond', 'pineWood', 'pineLeaves', 'obsidian', 'bedrock'];
const itemKinds = ['rawMeat', 'rottenFlesh'];
const inventoryKinds = new Set([...blockKinds, ...itemKinds]);
const blockLabels = {
  grass: 'Grass', dirt: 'Dirt', stone: 'Stone', cobble: 'Cobblestone', gravel: 'Gravel',
  sand: 'Sand', clay: 'Clay', snow: 'Snow', wood: 'Log', planks: 'Planks',
  brick: 'Brick', glass: 'Glass', leaves: 'Leaves', coal: 'Coal Ore', iron: 'Iron Ore',
  gold: 'Gold Ore', diamond: 'Diamond Ore', pineWood: 'Pine Log', pineLeaves: 'Pine Leaves',
  obsidian: 'Obsidian', bedrock: 'Bedrock', rawMeat: 'Raw Meat', rottenFlesh: 'Rotten Flesh'
};
const categories = ['grassTop', 'grassSide', 'dirt', 'stone', 'wood', 'bark', 'leaves', 'pineWood', 'pineBark', 'pineLeaves', 'cobble', 'gravel', 'sand', 'clay', 'snow', 'planks', 'brick', 'glass', 'coal', 'iron', 'gold', 'diamond', 'obsidian', 'bedrock'];
const blockCategory = {
  grass: (face) => face === 2 ? 'grassTop' : face === 3 ? 'dirt' : 'grassSide',
  dirt: () => 'dirt',
  stone: () => 'stone',
  cobble: () => 'cobble',
  gravel: () => 'gravel',
  sand: () => 'sand',
  clay: () => 'clay',
  snow: () => 'snow',
  wood: (face) => face === 2 || face === 3 ? 'wood' : 'bark',
  planks: () => 'planks',
  brick: () => 'brick',
  glass: () => 'glass',
  leaves: () => 'leaves',
  pineWood: (face) => face === 2 || face === 3 ? 'pineWood' : 'pineBark',
  pineLeaves: () => 'pineLeaves',
  coal: () => 'coal',
  iron: () => 'iron',
  gold: () => 'gold',
  diamond: () => 'diamond',
  obsidian: () => 'obsidian',
  bedrock: () => 'bedrock'
};
const WORLD_RADIUS = 52;
const DISCOVERY_TOTAL = 9;
const TEX = 32;
const hex = (value) => [(value >> 16) & 255, (value >> 8) & 255, value & 255];
const mix = (a, b, t) => a.map((channel, i) => channel + (b[i] - channel) * t);

function makeNoise(seedValue) {
  let seed = seedValue >>> 0;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const grid = Array.from({ length: 32 * 32 }, random);
  const smooth = (t) => t * t * (3 - 2 * t);
  const value = (x, y, period) => {
    const lattice = (cx, cy) => grid[(((cy % period) + period) % period) * 32 + (((cx % period) + period) % period)];
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = smooth(x - ix);
    const fy = smooth(y - iy);
    const top = lattice(ix, iy) * (1 - fx) + lattice(ix + 1, iy) * fx;
    const bottom = lattice(ix, iy + 1) * (1 - fx) + lattice(ix + 1, iy + 1) * fx;
    return top * (1 - fy) + bottom * fy;
  };
  // Tileable fractal noise: each octave's lattice wraps at its own frequency.
  const fbm = (u, v) => {
    let sum = 0;
    let amp = 0.5;
    let freq = 4;
    for (let octave = 0; octave < 4; octave += 1) {
      sum += value(u * freq, v * freq, freq) * amp;
      amp *= 0.5;
      freq *= 2;
    }
    return sum / 0.9375;
  };
  return { random, fbm };
}

const paintTexture = {
  grassTop(x, y, n) {
    const base = mix(hex(0x4f7f33), hex(0x7fae48), n.fbm(x / TEX, y / TEX));
    const blade = n.random();
    if (blade > 0.86) return mix(base, hex(0xa6cf62), 0.55);
    if (blade < 0.12) return mix(base, hex(0x2f5a22), 0.5);
    return base;
  },
  dirt(x, y, n) {
    const base = mix(hex(0x6e4a2b), hex(0x9a6e45), n.fbm(x / TEX, y / TEX));
    const speck = n.random();
    if (speck > 0.93) return mix(base, hex(0xc2a37a), 0.55);
    if (speck < 0.07) return mix(base, hex(0x3d2918), 0.6);
    return base;
  },
  grassSide(x, y, n) {
    const fringe = 6 + Math.round(n.fbm(x / TEX + 0.37, 0.5) * 6);
    if (y < fringe - 2) return paintTexture.grassTop(x, y, n);
    if (y < fringe) return mix(paintTexture.grassTop(x, y, n), paintTexture.dirt(x, y, n), (y - (fringe - 2)) / 2);
    return paintTexture.dirt(x, y, n);
  },
  stone(x, y, n) {
    const base = mix(hex(0x6f7476), hex(0x9a9c99), n.fbm(x / TEX + 0.2, y / TEX + 0.6));
    const cracks = Math.abs(n.fbm(x / TEX * 1.7 + 3.1, y / TEX * 1.7 + 1.3) - 0.5);
    if (cracks < 0.022) return mix(base, hex(0x3b3f42), 0.7);
    const speck = n.random();
    if (speck > 0.95) return mix(base, hex(0xc4c4bd), 0.5);
    if (speck < 0.05) return mix(base, hex(0x4b4f52), 0.5);
    return base;
  },
  wood(x, y, n) {
    const dx = (x + 0.5) / TEX - 0.5;
    const dy = (y + 0.5) / TEX - 0.5;
    const ring = Math.sin(Math.hypot(dx, dy) * 38 + n.fbm(x / TEX, y / TEX) * 3);
    const edge = Math.max(Math.abs(dx), Math.abs(dy));
    let color = mix(hex(0xa47c46), hex(0xd2ac6e), ring * 0.5 + 0.5);
    if (edge > 0.44) color = mix(color, hex(0x6d4a28), 0.65);
    return color;
  },
  bark(x, y, n) {
    const groove = n.fbm(x / TEX * 2.2, y / TEX * 0.35);
    let color = mix(hex(0x4c3520), hex(0x7e5a36), groove);
    if (Math.sin(x * 1.9 + groove * 9) > 0.78) color = mix(color, hex(0x2a1b0f), 0.6);
    if (n.random() > 0.94) color = mix(color, hex(0x9d7a4d), 0.4);
    return color;
  },
  leaves(x, y, n) {
    const field = n.fbm(x / TEX + 0.5, y / TEX + 0.1);
    const base = mix(hex(0x2f6a2a), hex(0x66a843), field);
    const hole = n.fbm(x / TEX * 1.9 + 7, y / TEX * 1.9 + 2);
    const color = n.random() > 0.9 ? mix(base, hex(0x9bd05a), 0.5) : base;
    return [...color, hole < 0.31 ? 0 : 255];
  },
  pineWood(x, y, n) {
    const dx = (x + 0.5) / TEX - 0.5;
    const dy = (y + 0.5) / TEX - 0.5;
    const ring = Math.sin(Math.hypot(dx, dy) * 32 + n.fbm(x / TEX, y / TEX) * 3);
    const edge = Math.max(Math.abs(dx), Math.abs(dy));
    let color = mix(hex(0x8b6643), hex(0xb78a58), ring * 0.5 + 0.5);
    if (edge > 0.44) color = mix(color, hex(0x51391f), 0.65);
    return color;
  },
  pineBark(x, y, n) {
    const groove = n.fbm(x / TEX * 2.2, y / TEX * 0.3);
    return mix(hex(0x382a20), hex(0x765238), groove);
  },
  pineLeaves(x, y, n) {
    const field = n.fbm(x / TEX + 0.5, y / TEX + 0.1);
    const base = mix(hex(0x244d45), hex(0x477b63), field);
    const hole = n.fbm(x / TEX * 1.9 + 7, y / TEX * 1.9 + 2);
    return [...base, hole < 0.3 ? 0 : 255];
  },
  cobble(x, y, n) {
    const seam = (x + (Math.floor(y / 8) % 2) * 4) % 8 < 1 || y % 8 < 1;
    return seam ? hex(0x454947) : mix(hex(0x666d6a), hex(0x969b96), n.fbm(x / 8, y / 8));
  },
  gravel(x, y, n) {
    const tone = n.random();
    return tone > 0.88 ? hex(0x9f9583) : tone < 0.16 ? hex(0x555550) : hex(0x797970);
  },
  sand(x, y, n) {
    const tone = n.fbm(x / TEX, y / TEX) * 0.75 + n.random() * 0.25;
    return mix(hex(0xb69b62), hex(0xe4cf91), tone);
  },
  clay(x, y, n) {
    const tone = n.fbm(x / TEX, y / TEX);
    return mix(hex(0x777e85), hex(0xa6a7a0), tone);
  },
  snow(x, y, n) {
    const tone = n.random();
    return tone > 0.94 ? hex(0xc9d9e3) : mix(hex(0xdce9ee), hex(0xffffff), tone);
  },
  planks(x, y, n) {
    const line = y % 8 < 1 || (Math.floor(y / 8) % 2 === 0 && x % 16 < 1) || (Math.floor(y / 8) % 2 === 1 && (x + 8) % 16 < 1);
    return line ? hex(0x65462a) : mix(hex(0x9a6b3f), hex(0xc28b50), n.fbm(x / TEX, y / 8));
  },
  brick(x, y, n) {
    const line = y % 8 < 1 || (Math.floor(y / 8) % 2 === 0 && x % 16 < 1) || (Math.floor(y / 8) % 2 === 1 && (x + 8) % 16 < 1);
    return line ? hex(0x786e62) : mix(hex(0x8f4938), hex(0xb6634b), n.fbm(x / 12, y / 8));
  },
  glass(x, y, n) {
    const glint = (x + y) % 13 < 2;
    return [...(glint ? hex(0xf1ffff) : hex(0xa9d6d8)), glint ? 210 : 105 + Math.round(n.random() * 25)];
  },
  coal(x, y, n) {
    const base = mix(hex(0x666a69), hex(0x92928d), n.fbm(x / TEX, y / TEX));
    return n.random() > 0.76 ? mix(base, hex(0x272b2c), 0.85) : base;
  },
  iron(x, y, n) {
    const base = mix(hex(0x707575), hex(0x99978c), n.fbm(x / TEX, y / TEX));
    return n.random() > 0.78 ? mix(base, hex(0xb36d49), 0.8) : base;
  },
  gold(x, y, n) {
    const stone = hex(0x656969);
    return n.random() > 0.77 ? mix(hex(0xc39725), hex(0xf2d45a), n.fbm(x / 8, y / 8)) : stone;
  },
  diamond(x, y, n) {
    const base = mix(hex(0x656969), hex(0x858985), n.fbm(x / TEX, y / TEX));
    return n.random() > 0.8 ? mix(base, hex(0x58d3c4), 0.85) : base;
  },
  obsidian(x, y, n) {
    return mix(hex(0x171421), hex(0x49365d), n.fbm(x / TEX, y / TEX));
  },
  bedrock(x, y, n) {
    return n.random() > 0.5 ? hex(0x292c2c) : hex(0x474947);
  }
};

const textures = Object.fromEntries(categories.map((category, index) => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TEX;
  const context = canvas.getContext('2d');
  const image = context.createImageData(TEX, TEX);
  const noise = makeNoise(0x9e3779b1 * (index + 1));
  for (let y = 0; y < TEX; y += 1) {
    for (let x = 0; x < TEX; x += 1) {
      const [r, g, b, a = 255] = paintTexture[category](x, y, noise);
      const jitter = 0.94 + noise.random() * 0.12;
      const offset = (y * TEX + x) * 4;
      image.data[offset] = Math.min(255, r * jitter);
      image.data[offset + 1] = Math.min(255, g * jitter);
      image.data[offset + 2] = Math.min(255, b * jitter);
      image.data[offset + 3] = a;
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapLinearFilter;
  texture.anisotropy = 4;
  texture.generateMipmaps = true;
  return [category, texture];
}));
const materials = categories.map((category) => new THREE.MeshLambertMaterial({
  map: textures[category],
  vertexColors: true,
  transparent: category === 'leaves' || category === 'pineLeaves' || category === 'glass',
  alphaTest: category === 'leaves' || category === 'pineLeaves' ? 0.5 : category === 'glass' ? 0.08 : 0,
  side: THREE.DoubleSide
}));

const WORLD_STORAGE_KEY = 'wildblock.worlds.v1';
const ACTIVE_WORLD_KEY = 'wildblock.activeWorld';
const INVENTORY_SIZE = 36;
const HOTBAR_SIZE = 9;
const STACK_SIZE = 64;
function emptyInventory() {
  return Array(INVENTORY_SIZE).fill(null);
}
function initialInventory(mode) {
  const slots = emptyInventory();
  if (mode === 'creative') {
    blockKinds.slice(0, HOTBAR_SIZE).forEach((kind, index) => {
      slots[index] = { kind, count: 1 };
    });
  }
  return slots;
}
function loadInventory(world, mode) {
  const slots = emptyInventory();
  if (Array.isArray(world.inventorySlots)) {
    for (let index = 0; index < INVENTORY_SIZE; index += 1) {
      const slot = world.inventorySlots[index];
      if (slot && inventoryKinds.has(slot.kind) && Number.isSafeInteger(slot.count) && slot.count > 0) {
        slots[index] = { kind: slot.kind, count: Math.min(slot.count, STACK_SIZE) };
      }
    }
    return slots;
  }
  let nextSlot = 0;
  let overflow = 0;
  if (world.inventory && typeof world.inventory === 'object' && !Array.isArray(world.inventory)) {
    for (const kind of inventoryKinds) {
      let remaining = Number.isSafeInteger(world.inventory[kind]) ? Math.max(0, world.inventory[kind]) : 0;
      while (remaining > 0 && nextSlot < INVENTORY_SIZE) {
        const count = Math.min(remaining, STACK_SIZE);
        slots[nextSlot] = { kind, count };
        remaining -= count;
        nextSlot += 1;
      }
      overflow += remaining;
    }
  }
  if (overflow > 0) console.warn(`Legacy inventory exceeded the new ${INVENTORY_SIZE}-slot capacity by ${overflow} items.`);
  return nextSlot === 0 ? initialInventory(mode) : slots;
}
function makeDefaultWorld() {
  return { id: 'the-green', name: 'The Green', seed: 20240607, mode: 'creative', health: 20, hunger: 20, edits: {}, inventorySlots: initialInventory('creative'), discoveries: [], spawn: { x: 0.5, z: 0.5 } };
}
function loadWorlds() {
  const saved = localStorage.getItem(WORLD_STORAGE_KEY);
  if (!saved) return [makeDefaultWorld()];
  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new TypeError('World list is not an array.');
    const valid = parsed.filter((world) => world && typeof world.id === 'string' && typeof world.name === 'string' && Number.isSafeInteger(world.seed))
      .map((world) => {
        const edits = {};
        if (world.edits && typeof world.edits === 'object' && !Array.isArray(world.edits)) {
          for (const [key, kind] of Object.entries(world.edits)) {
            if (/^-?\d+,-?\d+,-?\d+$/.test(key) && (kind === null || blockKinds.includes(kind))) edits[key] = kind;
          }
        }
        const mode = world.mode === 'survival' ? 'survival' : 'creative';
        const health = Number.isFinite(world.health) ? THREE.MathUtils.clamp(world.health, 1, 20) : 20;
        const hunger = Number.isFinite(world.hunger) ? THREE.MathUtils.clamp(world.hunger, 0, 20) : 20;
        const inventorySlots = loadInventory(world, mode);
        const discoveries = Array.isArray(world.discoveries)
          ? [...new Set(world.discoveries.filter((item) => typeof item === 'string').map((item) => item.slice(0, 64)))].slice(0, DISCOVERY_TOTAL)
          : [];
        const spawn = world.spawn && Number.isFinite(world.spawn.x) && Number.isFinite(world.spawn.z)
          ? { x: THREE.MathUtils.clamp(world.spawn.x, -WORLD_RADIUS + 0.5, WORLD_RADIUS - 0.5), z: THREE.MathUtils.clamp(world.spawn.z, -WORLD_RADIUS + 0.5, WORLD_RADIUS - 0.5) }
          : { x: 0.5, z: 0.5 };
        return {
          id: world.id,
          name: world.name.slice(0, 32),
          seed: world.seed,
          mode,
          health,
          hunger,
          edits,
          inventorySlots,
          discoveries,
          spawn
        };
      });
    return valid.length ? valid : [makeDefaultWorld()];
  } catch (error) {
    console.error('Could not load saved worlds:', error);
    return [makeDefaultWorld()];
  }
}
let worlds = loadWorlds();
let activeWorldId = localStorage.getItem(ACTIVE_WORLD_KEY);
let activeWorld = worlds.find((world) => world.id === activeWorldId) ?? worlds[0];
let selectedWorldId = activeWorld.id;
let saveTimer;
function saveWorlds() {
  try {
    localStorage.setItem(WORLD_STORAGE_KEY, JSON.stringify(worlds));
    localStorage.setItem(ACTIVE_WORLD_KEY, activeWorld.id);
  } catch (error) {
    console.error('Could not save worlds to this browser:', error);
    const status = document.querySelector('#world-message');
    if (status) status.textContent = 'Could not save world data. Browser storage may be full.';
  }
}
function queueWorldSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveWorlds, 300);
}
const blocks = new Map();
const keyOf = (x, y, z) => `${x},${y},${z}`;
const getBlock = (x, y, z) => blocks.get(keyOf(x, y, z));
const setBlock = (x, y, z, kind) => {
  const key = keyOf(x, y, z);
  if (kind) blocks.set(key, kind);
  else blocks.delete(key);
  activeWorld.edits[key] = kind ?? null;
  queueWorldSave();
};

function seeded(x, z, seed) {
  const n = Math.sin(x * 127.1 + z * 311.7 + seed * 0.00013) * 43758.5453;
  return n - Math.floor(n);
}
function worldNoise(x, z, seed, scale) {
  const sx = x / scale;
  const sz = z / scale;
  const x0 = Math.floor(sx);
  const z0 = Math.floor(sz);
  const tx = sx - x0;
  const tz = sz - z0;
  const smooth = (value) => value * value * (3 - 2 * value);
  const mixValue = (a, b, amount) => a + (b - a) * amount;
  const top = mixValue(seeded(x0, z0, seed), seeded(x0 + 1, z0, seed), smooth(tx));
  const bottom = mixValue(seeded(x0, z0 + 1, seed), seeded(x0 + 1, z0 + 1, seed), smooth(tx));
  return mixValue(top, bottom, smooth(tz));
}
function biomeAt(x, z, seed) {
  const temperature = worldNoise(x + 31, z - 17, seed + 101, 34);
  const moisture = worldNoise(x - 59, z + 43, seed + 307, 30);
  if (temperature < 0.24) return { id: 'tundra', label: 'Tundra' };
  if (temperature > 0.68 && moisture < 0.47) return { id: 'desert', label: 'Desert' };
  if (moisture > 0.66) return { id: 'forest', label: 'Forest' };
  if (worldNoise(x, z, seed + 511, 20) > 0.67) return { id: 'highlands', label: 'Highlands' };
  return { id: 'meadow', label: 'Meadow' };
}
function terrainHeight(x, z, seed = activeWorld.seed) {
  const biome = biomeAt(x, z, seed);
  const phaseX = ((seed >>> 0) % 65536) / 65536 * Math.PI * 2;
  const phaseZ = ((seed >>> 16) % 65536) / 65536 * Math.PI * 2;
  const rolling = 5 + Math.sin(x * 0.085 + phaseX) * 1.6 + Math.cos(z * 0.09 + phaseZ) * 1.5 +
    Math.sin((x + z) * 0.055 + phaseX) * 1.2;
  const roughness = worldNoise(x, z, seed + 743, 17);
  const relief = biome.id === 'highlands' ? roughness * 20 : biome.id === 'tundra' ? roughness * 6 : biome.id === 'desert' ? roughness * 2 : roughness * 4;
  return THREE.MathUtils.clamp(Math.floor(rolling + relief), 3, 26);
}
function getLandmarks(seed) {
  const anchors = [
    { x: -37, z: -11, title: 'Forgotten Shrine' },
    { x: 36, z: 12, title: 'Old Watchtower' },
    { x: -9, z: 38, title: 'Wayfarer Camp' },
    { x: 12, z: -38, title: 'Broken Monument' }
  ];
  return anchors.map((anchor, index) => {
    const x = anchor.x + Math.round((seeded(index + 19, index * 7 + 3, seed) - 0.5) * 10);
    const z = anchor.z + Math.round((seeded(index * 5 + 11, index + 29, seed) - 0.5) * 10);
    const biome = biomeAt(x, z, seed);
    return { id: `landmark-${index}`, x, z, title: `${biome.label} ${anchor.title}` };
  });
}
function buildLandmark(landmark, seed) {
  const baseY = terrainHeight(landmark.x, landmark.z, seed);
  for (let dx = -4; dx <= 4; dx += 1) {
    for (let dz = -4; dz <= 4; dz += 1) {
      for (let y = baseY + 1; y <= baseY + 8; y += 1) {
        const kind = getBlock(landmark.x + dx, y, landmark.z + dz);
        if (kind === 'wood' || kind === 'leaves' || kind === 'pineWood' || kind === 'pineLeaves') {
          blocks.delete(keyOf(landmark.x + dx, y, landmark.z + dz));
        }
      }
      if (Math.max(Math.abs(dx), Math.abs(dz)) === 3) {
        const surfaceY = terrainHeight(landmark.x + dx, landmark.z + dz, seed);
        blocks.set(keyOf(landmark.x + dx, surfaceY + 1, landmark.z + dz), 'cobble');
      }
    }
  }
  for (const [dx, dz] of [[-3, -3], [-3, 3], [3, -3], [3, 3]]) {
    const surfaceY = terrainHeight(landmark.x + dx, landmark.z + dz, seed);
    for (let dy = 1; dy <= 4; dy += 1) blocks.set(keyOf(landmark.x + dx, surfaceY + dy, landmark.z + dz), 'cobble');
    blocks.set(keyOf(landmark.x + dx, surfaceY + 5, landmark.z + dz), 'stone');
  }
  blocks.set(keyOf(landmark.x, baseY + 1, landmark.z), 'gold');
  blocks.set(keyOf(landmark.x, baseY, landmark.z), 'cobble');
}
let activeLandmarks = [];

function generateWorld(world) {
  blocks.clear();
  for (let x = -WORLD_RADIUS; x < WORLD_RADIUS; x += 1) {
    for (let z = -WORLD_RADIUS; z < WORLD_RADIUS; z += 1) {
      const height = terrainHeight(x, z, world.seed);
      const biome = biomeAt(x, z, world.seed);
      for (let y = 0; y <= height; y += 1) {
        if (y > 1 && y < height - 3 && worldNoise(x + y * 0.22, z - y * 0.19, world.seed + 911, 8) > 0.84) continue;
        let kind = y === 0 ? 'bedrock' : y === height
          ? biome.id === 'desert' ? 'sand' : biome.id === 'tundra' || biome.id === 'highlands' && height > 17 ? 'snow' : biome.id === 'highlands' && height > 12 ? 'stone' : 'grass'
          : y >= height - (biome.id === 'desert' ? 4 : 2) ? biome.id === 'desert' ? 'sand' : 'dirt' : 'stone';
        if (kind === 'stone' && y > 1) {
          const ore = worldNoise(x + y * 0.31, z - y * 0.27, world.seed + 1201 + y * 37, 4);
          if (y <= 4 && ore > 0.997) kind = 'diamond';
          else if (y <= 8 && ore > 0.993) kind = 'gold';
          else if (ore > 0.985) kind = 'iron';
          else if (ore > 0.96) kind = 'coal';
        }
        blocks.set(keyOf(x, y, z), kind);
      }
      const treeOdds = biome.id === 'forest' ? 0.95 : biome.id === 'tundra' || biome.id === 'highlands' ? 0.985 : biome.id === 'meadow' ? 0.992 : 1;
      if (seeded(x, z, world.seed + 1709) > treeOdds && Math.hypot(x, z) > 9) {
        const pine = biome.id === 'tundra' || biome.id === 'highlands';
        const trunk = pine ? 'pineWood' : 'wood';
        const foliage = pine ? 'pineLeaves' : 'leaves';
        const trunkHeight = 4 + Math.floor(seeded(x + 17, z - 3, world.seed) * 3);
        for (let y = height + 1; y <= height + trunkHeight; y += 1) blocks.set(keyOf(x, y, z), trunk);
        const canopyStart = height + trunkHeight - (pine ? 4 : 2);
        for (let ly = canopyStart; ly <= height + trunkHeight + (pine ? 2 : 1); ly += 1) {
          const layer = ly - canopyStart;
          const radius = pine ? Math.max(0, 2 - Math.floor(layer / 2)) : layer === trunkHeight - 1 ? 1 : 2;
          for (let lx = x - radius; lx <= x + radius; lx += 1) {
            for (let lz = z - radius; lz <= z + radius; lz += 1) {
              if (Math.abs(lx - x) + Math.abs(lz - z) <= radius + 1 && !blocks.has(keyOf(lx, ly, lz))) {
                blocks.set(keyOf(lx, ly, lz), foliage);
              }
            }
          }
        }
      }
    }
  }
  activeLandmarks = getLandmarks(world.seed);
  for (const landmark of activeLandmarks) buildLandmark(landmark, world.seed);
  for (const [key, kind] of Object.entries(world.edits)) {
    if (kind === null) blocks.delete(key);
    else if (blockKinds.includes(kind)) blocks.set(key, kind);
  }
}

const faces = [
  { direction: [1, 0, 0], corners: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
  { direction: [-1, 0, 0], corners: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]] },
  { direction: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { direction: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { direction: [0, 0, 1], corners: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]] },
  { direction: [0, 0, -1], corners: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]] }
];
let worldMeshes = [];
function rebuildWorld() {
  for (const mesh of worldMeshes) {
    scene.remove(mesh);
    mesh.geometry.dispose();
  }
  const buffers = Object.fromEntries(categories.map((category) => [category, { positions: [], uvs: [], normals: [], colors: [] }]));
  const uv = [[0, 0], [0, 1], [1, 1], [1, 0]];
  const solid = (x, y, z) => {
    const kind = getBlock(x, y, z);
    return kind && kind !== 'leaves' && kind !== 'pineLeaves' ? 1 : 0;
  };
  for (const [key, kind] of blocks) {
    const [x, y, z] = key.split(',').map(Number);
    for (let faceIndex = 0; faceIndex < faces.length; faceIndex += 1) {
      const { direction, corners } = faces[faceIndex];
      if (getBlock(x + direction[0], y + direction[1], z + direction[2])) continue;
      const category = blockCategory[kind](faceIndex);
      const buffer = buffers[category];
      const normal = direction;
      const axis = direction[0] ? 0 : direction[1] ? 1 : 2;
      const tangents = [0, 1, 2].filter((a) => a !== axis);
      const shades = corners.map((corner) => {
        const offsets = tangents.map((a) => (corner[a] ? 1 : -1));
        const base = [x + direction[0], y + direction[1], z + direction[2]];
        const side1 = [...base];
        const side2 = [...base];
        const diagonal = [...base];
        side1[tangents[0]] += offsets[0];
        side2[tangents[1]] += offsets[1];
        diagonal[tangents[0]] += offsets[0];
        diagonal[tangents[1]] += offsets[1];
        const a = solid(...side1);
        const b = solid(...side2);
        const c = a && b ? 3 : a + b + solid(...diagonal);
        return 1 - c * 0.2;
      });
      const order = [0, 1, 2, 0, 2, 3];
      for (const cornerIndex of order) {
        const corner = corners[cornerIndex];
        buffer.positions.push(x + corner[0], y + corner[1], z + corner[2]);
        buffer.uvs.push(...uv[cornerIndex]);
        buffer.normals.push(...normal);
        const shade = shades[cornerIndex];
        buffer.colors.push(shade, shade, shade);
      }
    }
  }
  worldMeshes = categories.map((category, materialIndex) => {
    const data = buffers[category];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(data.uvs, 2));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(data.colors, 3));
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, materials[materialIndex]);
    mesh.userData.category = category;
    scene.add(mesh);
    return mesh;
  });
}
generateWorld(activeWorld);
rebuildWorld();

const player = { x: activeWorld.spawn.x, y: findSpawnHeight(activeWorld), z: activeWorld.spawn.z, vy: 0, yaw: Math.PI * 0.72, pitch: -0.12, grounded: false };
const PLAYER_RADIUS = 0.29;
const PLAYER_HEIGHT = 1.78;
const EYE_HEIGHT = 1.58;
const PHYSICS_STEP = 1 / 120;
const mobObjects = new THREE.Group();
scene.add(mobObjects);
const mobCube = new THREE.BoxGeometry(1, 1, 1);
const mobMaterials = Object.fromEntries(Object.entries({
  zombieHead: 0x6d9a58, zombieBody: 0x3f7868, zombieLegs: 0x364c79,
  sheep: 0xe9e6d9, sheepFace: 0xaaa18d, pig: 0xd98986, pigFace: 0xe6aaa1,
  legs: 0x544d42
}).map(([name, color]) => [name, new THREE.MeshLambertMaterial({ color })]));
const mobs = [];
let targetMob = null;
let nextMobId = 0;
let worldTime = 0.28;
let mobSpawnTimer = 0;
let playerAttackTimer = 0;
let sprintDrainTimer = 0;
let regenerationTimer = 0;
let starvationTimer = 0;
let isNight = false;
const cameraDirection = new THREE.Vector3();
const raycaster = new THREE.Raycaster();
raycaster.far = 6.2;
const outline = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1.012, 1.012, 1.012)),
  new THREE.LineBasicMaterial({ color: 0xfff0b0, depthTest: false, transparent: true, opacity: 0.9 })
);
outline.visible = false;
outline.renderOrder = 20;
scene.add(outline);

const keys = new Set();
let locked = false;
let selectedHotbarSlot = 0;
let inventoryCursor = null;
let inventoryCursorOrigin = null;
let openingInventory = false;
let targetHit = null;
let lastFrame = performance.now();
let physicsAccumulator = 0;
let toastTimer;
const titleScreen = document.querySelector('#title-screen');
const menuViews = [...document.querySelectorAll('.menu-view')];
const crosshair = document.querySelector('#crosshair');
const targetName = document.querySelector('#target-name');
const toast = document.querySelector('#toast');
let gameStarted = false;
let optionsReturnView = 'main';
const storedNumber = (key, fallback, min, max) => {
  const raw = localStorage.getItem(key);
  const value = raw === null ? fallback : Number(raw);
  return Number.isFinite(value) ? THREE.MathUtils.clamp(value, min, max) : fallback;
};
let mouseSensitivity = storedNumber('wildblock.mouseSensitivity', 1, 0.4, 2);
let fieldOfView = storedNumber('wildblock.fov', 74, 60, 110);
let renderDistance = storedNumber('wildblock.renderDistance', 96, 32, 180);
let invertMouseY = localStorage.getItem('wildblock.invertMouseY') === 'true';
const sensitivitySlider = document.querySelector('#sensitivity');
sensitivitySlider.value = String(Math.round(mouseSensitivity * 100));
document.querySelector('#sensitivity-value').value = `${sensitivitySlider.value}%`;
const fovSlider = document.querySelector('#fov-setting');
fovSlider.value = String(fieldOfView);
document.querySelector('#fov-value').value = `${fieldOfView}°`;
const distanceSlider = document.querySelector('#render-distance');
distanceSlider.value = String(renderDistance);
document.querySelector('#render-distance-value').value = `${renderDistance} blocks`;
const invertMouseToggle = document.querySelector('#invert-mouse');
invertMouseToggle.checked = invertMouseY;
camera.fov = fieldOfView;
camera.updateProjectionMatrix();
scene.fog.near = Math.min(36, renderDistance * 0.35);
scene.fog.far = renderDistance;

function notify(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 1400);
}
function showMenu(view) {
  for (const menuView of menuViews) menuView.hidden = menuView.id !== `view-${view}`;
  titleScreen.classList.remove('hidden');
  titleScreen.classList.toggle('inventory-open', view === 'inventory');
  document.body.classList.remove('in-world');
}
function openOptions(returnView) {
  optionsReturnView = returnView;
  showMenu('options');
}
function showPointerError(message) {
  const status = titleScreen.querySelector('.menu-view:not([hidden]) .menu-message');
  if (status) status.textContent = message;
}
function renderWorldList() {
  const list = document.querySelector('#world-list');
  list.replaceChildren();
  for (const world of worlds) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `world-card${world.id === selectedWorldId ? ' selected' : ''}`;
    card.setAttribute('aria-pressed', String(world.id === selectedWorldId));
    const thumbnail = document.createElement('span');
    thumbnail.className = 'world-thumbnail';
    thumbnail.setAttribute('aria-hidden', 'true');
    thumbnail.innerHTML = '<i></i><b></b>';
    const details = document.createElement('span');
    details.className = 'world-details';
    const name = document.createElement('strong');
    name.textContent = world.name;
    const info = document.createElement('small');
    info.textContent = `${world.mode === 'creative' ? 'Creative' : 'Survival'} · Seed ${world.seed}`;
    details.append(name, info);
    const arrow = document.createElement('span');
    arrow.className = 'world-arrow';
    arrow.textContent = '›';
    card.append(thumbnail, details, arrow);
    card.addEventListener('click', () => {
      selectedWorldId = world.id;
      renderWorldList();
    });
    list.append(card);
  }
  document.querySelector('#delete-world-button').disabled = worlds.length <= 1;
}
function openWorldSettings(mode) {
  const world = worlds.find((item) => item.id === selectedWorldId);
  const editing = mode === 'edit' && world;
  const form = document.querySelector('#world-settings-form');
  form.dataset.mode = editing ? 'edit' : 'create';
  document.querySelector('#world-settings-kicker').textContent = editing ? 'WORLD SETTINGS' : 'NEW WORLD';
  document.querySelector('#world-settings-title').textContent = editing ? 'Edit World' : 'Create World';
  document.querySelector('#save-world-settings-button').textContent = editing ? 'Save Changes' : 'Create World';
  document.querySelector('#world-name-input').value = editing ? world.name : 'New World';
  document.querySelector('#world-seed-input').value = String(editing ? world.seed : Math.floor(Math.random() * 2_000_000_000));
  document.querySelector('#world-mode-input').value = editing ? world.mode : 'creative';
  document.querySelector('#world-settings-message').textContent = '';
  showMenu('world-settings');
}
function findSpawnHeight(world) {
  const x = Math.floor(world.spawn.x);
  const z = Math.floor(world.spawn.z);
  for (let y = 64; y >= 0; y -= 1) {
    if (getBlock(x, y, z)) return y + 1;
  }
  return terrainHeight(x, z, world.seed) + 1;
}
function activateWorld(world) {
  activeWorld = world;
  activeWorldId = world.id;
  selectedWorldId = world.id;
  generateWorld(world);
  rebuildWorld();
  player.x = world.spawn.x;
  player.z = world.spawn.z;
  player.y = findSpawnHeight(world);
  player.vy = 0;
  player.grounded = false;
  worldTime = 0.28;
  isNight = false;
  mobSpawnTimer = 0;
  sprintDrainTimer = 0;
  regenerationTimer = 0;
  starvationTimer = 0;
  resetMobs();
  activeBiome = null;
  updateCamera();
  updateWorldHud();
  renderHotbar();
  saveWorlds();
}
function updateWorldHud() {
  document.querySelector('#game-mode-label').textContent = `${activeWorld.mode.toUpperCase()} MODE`;
  document.querySelector('#world-status-label').textContent = activeWorld.name.toUpperCase();
  document.querySelector('#coordinates').textContent = `0, 0 · ${biomeAt(0, 0, activeWorld.seed).label.toUpperCase()}`;
  updateSurvivalHud();
}
function updateSurvivalHud() {
  const status = document.querySelector('#survival-status');
  status.hidden = activeWorld.mode !== 'survival';
  document.querySelector('#health-value').textContent = `${Math.ceil(activeWorld.health)} / 20`;
  document.querySelector('#hunger-value').textContent = `${Math.ceil(activeWorld.hunger)} / 20`;
  document.querySelector('#health-fill').style.width = `${activeWorld.health / 20 * 100}%`;
  document.querySelector('#hunger-fill').style.width = `${activeWorld.hunger / 20 * 100}%`;
  document.querySelector('#daytime-label').textContent = isNight ? 'NIGHT' : 'DAY';
}
function surfaceAt(x, z) {
  const blockX = Math.floor(x);
  const blockZ = Math.floor(z);
  for (let y = 64; y >= 0; y -= 1) {
    const block = getBlock(blockX, y, blockZ);
    if (block) return { y: y + 1, block, blockX, blockZ };
  }
  return null;
}
function mobSpawnPoint(minDistance, maxDistance) {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const angle = Math.random() * Math.PI * 2;
    const distance = minDistance + Math.random() * (maxDistance - minDistance);
    const x = player.x + Math.cos(angle) * distance;
    const z = player.z + Math.sin(angle) * distance;
    if (Math.abs(x) > WORLD_RADIUS - 2 || Math.abs(z) > WORLD_RADIUS - 2) continue;
    const surface = surfaceAt(x, z);
    if (!surface || !['grass', 'dirt', 'sand', 'snow'].includes(surface.block)) continue;
    if (getBlock(surface.blockX, surface.y, surface.blockZ) || getBlock(surface.blockX, surface.y + 1, surface.blockZ)) continue;
    return { x, z, y: surface.y };
  }
  return null;
}
function addMobPart(group, mob, material, position, size, limbs = null) {
  const part = new THREE.Mesh(mobCube, material);
  part.position.set(...position);
  part.scale.set(...size);
  part.userData.mob = mob;
  group.add(part);
  if (limbs) limbs.push(part);
  return part;
}
function spawnMob(type, minDistance = 9, maxDistance = 20) {
  const point = mobSpawnPoint(minDistance, maxDistance);
  if (!point) return false;
  const mob = {
    id: nextMobId++,
    type,
    health: type === 'zombie' ? 10 : 6,
    maxHealth: type === 'zombie' ? 10 : 6,
    x: point.x,
    y: point.y,
    z: point.z,
    yaw: Math.random() * Math.PI * 2,
    wanderAngle: Math.random() * Math.PI * 2,
    wanderTimer: 1 + Math.random() * 4,
    attackTimer: 0,
    isMoving: Math.random() < 0.6,
    group: new THREE.Group(),
    legs: [],
    arms: []
  };
  mob.group.position.set(mob.x, mob.y, mob.z);
  if (type === 'zombie') {
    addMobPart(mob.group, mob, mobMaterials.zombieHead, [0, 1.55, 0], [0.55, 0.55, 0.55]);
    addMobPart(mob.group, mob, mobMaterials.zombieBody, [0, 0.95, 0], [0.62, 0.68, 0.34]);
    addMobPart(mob.group, mob, mobMaterials.zombieBody, [-0.43, 0.97, 0], [0.24, 0.72, 0.25], mob.arms);
    addMobPart(mob.group, mob, mobMaterials.zombieBody, [0.43, 0.97, 0], [0.24, 0.72, 0.25], mob.arms);
    addMobPart(mob.group, mob, mobMaterials.zombieLegs, [-0.17, 0.36, 0], [0.25, 0.68, 0.28], mob.legs);
    addMobPart(mob.group, mob, mobMaterials.zombieLegs, [0.17, 0.36, 0], [0.25, 0.68, 0.28], mob.legs);
  } else {
    const animal = type === 'sheep';
    const body = animal ? mobMaterials.sheep : mobMaterials.pig;
    const face = animal ? mobMaterials.sheepFace : mobMaterials.pigFace;
    addMobPart(mob.group, mob, body, [0, 0.62, 0], [0.92, 0.62, 0.58]);
    addMobPart(mob.group, mob, face, [0, 0.72, 0.46], [0.42, 0.42, 0.36]);
    for (const x of [-0.3, 0.3]) {
      for (const z of [-0.18, 0.18]) {
        addMobPart(mob.group, mob, mobMaterials.legs, [x, 0.2, z], [0.14, 0.4, 0.14], mob.legs);
      }
    }
  }
  mob.group.rotation.y = mob.yaw;
  mobObjects.add(mob.group);
  mobs.push(mob);
  return true;
}
function resetMobs() {
  for (const mob of mobs) mob.group.removeFromParent();
  mobs.length = 0;
  targetMob = null;
  spawnMob('sheep', 8, 15);
  spawnMob('pig', 9, 17);
  spawnMob('sheep', 11, 19);
}
function damagePlayer(amount) {
  if (activeWorld.mode !== 'survival') return;
  activeWorld.health = Math.max(0, activeWorld.health - amount);
  updateSurvivalHud();
  queueWorldSave();
  if (activeWorld.health > 0) return;
  player.x = activeWorld.spawn.x;
  player.z = activeWorld.spawn.z;
  player.y = findSpawnHeight(activeWorld);
  player.vy = 0;
  player.grounded = false;
  activeWorld.health = 20;
  activeWorld.hunger = Math.max(6, activeWorld.hunger);
  updateSurvivalHud();
  queueWorldSave();
  notify('You died and respawned at your world spawn');
}
function updateSurvival(delta) {
  if (activeWorld.mode !== 'survival') return;
  const moving = keys.has('KeyW') || keys.has('KeyA') || keys.has('KeyS') || keys.has('KeyD');
  const sprinting = moving && (keys.has('ShiftLeft') || keys.has('ShiftRight'));
  if (sprinting && activeWorld.hunger > 0) {
    sprintDrainTimer += delta;
    if (sprintDrainTimer >= 22) {
      sprintDrainTimer -= 22;
      activeWorld.hunger = Math.max(0, activeWorld.hunger - 1);
      queueWorldSave();
      updateSurvivalHud();
    }
  }
  if (activeWorld.health < 20 && activeWorld.hunger >= 18) {
    regenerationTimer += delta;
    if (regenerationTimer >= 8) {
      regenerationTimer -= 8;
      activeWorld.health = Math.min(20, activeWorld.health + 1);
      activeWorld.hunger = Math.max(0, activeWorld.hunger - 1);
      queueWorldSave();
      updateSurvivalHud();
    }
  } else {
    regenerationTimer = 0;
  }
  if (activeWorld.hunger <= 0 && activeWorld.health > 2) {
    starvationTimer += delta;
    if (starvationTimer >= 10) {
      starvationTimer -= 10;
      damagePlayer(1);
    }
  } else {
    starvationTimer = 0;
  }
}
function updateDayNight(delta) {
  worldTime = (worldTime + delta / 240) % 1;
  isNight = worldTime > 0.72 || worldTime < 0.22;
  const sunElevation = Math.sin((worldTime - 0.25) * Math.PI * 2);
  const darkness = sunElevation < -0.15 ? 0.72 : THREE.MathUtils.clamp((0.2 - sunElevation) * 0.55, 0, 0.4);
  const daySky = new THREE.Color(0xb9e0e9);
  const nightSky = new THREE.Color(0x19263a);
  scene.background.copy(daySky).lerp(nightSky, darkness);
  scene.fog.color.copy(scene.background);
  hemisphereLight.intensity = THREE.MathUtils.lerp(2.15, 0.72, darkness);
  sun.intensity = THREE.MathUtils.lerp(2.6, 0.2, darkness);
  sun.position.set(Math.cos((worldTime - 0.25) * Math.PI * 2) * 35, sunElevation * 55, 24);
  document.querySelector('#daytime-label').textContent = isNight ? 'NIGHT' : 'DAY';
}
function updateMobs(delta) {
  playerAttackTimer = Math.max(0, playerAttackTimer - delta);
  if (activeWorld.mode === 'survival' && isNight) {
    mobSpawnTimer += delta;
    if (mobSpawnTimer >= 8 && mobs.filter((mob) => mob.type === 'zombie').length < 4) {
      mobSpawnTimer = 0;
      spawnMob('zombie', 12, 24);
    }
  }
  for (const mob of [...mobs]) {
    let moving = false;
    const speed = mob.type === 'zombie' ? 1.25 : 0.65;
    const dx = player.x - mob.x;
    const dz = player.z - mob.z;
    const distance = Math.hypot(dx, dz);
    if (mob.type === 'zombie' && activeWorld.mode === 'survival' && isNight && distance < 24) {
      mob.yaw = Math.atan2(dx, dz);
      if (distance > 1.35) {
        mob.wanderAngle = mob.yaw;
        moving = true;
      } else {
        mob.attackTimer -= delta;
        if (mob.attackTimer <= 0) {
          mob.attackTimer = 1.4;
          damagePlayer(2);
        }
      }
    } else {
      mob.wanderTimer -= delta;
      if (mob.wanderTimer <= 0) {
        mob.wanderTimer = 2 + Math.random() * 4;
        mob.wanderAngle = Math.random() * Math.PI * 2;
        mob.isMoving = Math.random() < 0.65;
      }
      mob.yaw = mob.wanderAngle;
      moving = mob.isMoving;
    }
    if (moving) {
      const nextX = mob.x + Math.sin(mob.wanderAngle) * speed * delta;
      const nextZ = mob.z + Math.cos(mob.wanderAngle) * speed * delta;
      const surface = surfaceAt(nextX, nextZ);
      if (surface && Math.abs(surface.y - mob.y) <= 1.05 &&
        ['grass', 'dirt', 'sand', 'snow'].includes(surface.block) &&
        !getBlock(surface.blockX, surface.y, surface.blockZ) &&
        !getBlock(surface.blockX, surface.y + 1, surface.blockZ)) {
        mob.x = nextX;
        mob.z = nextZ;
        mob.y = surface.y;
      } else if (mob.type !== 'zombie' || distance >= 1.35) {
        mob.wanderTimer = 0;
      }
    }
    mob.group.position.set(mob.x, mob.y, mob.z);
    mob.group.rotation.y = mob.yaw;
    const stride = moving ? Math.sin(nowSeconds() * 8 + mob.id) * 0.42 : 0;
    mob.legs.forEach((limb, index) => { limb.rotation.x = index % 2 ? -stride : stride; });
    mob.arms.forEach((limb) => { limb.rotation.x = moving ? -stride : 0; });
  }
}
function nowSeconds() {
  return performance.now() / 1000;
}
function damageMob(mob) {
  if (!mob || !mobs.includes(mob) || playerAttackTimer > 0) return;
  if (Math.hypot(player.x - mob.x, player.z - mob.z) > 4.5) return;
  playerAttackTimer = 0.55;
  mob.health -= 3;
  notify(`${mob.type.toUpperCase()} · ${Math.max(0, mob.health)} HP`);
  if (mob.health > 0) return;
  mob.group.removeFromParent();
  mobs.splice(mobs.indexOf(mob), 1);
  targetMob = null;
  const drop = mob.type === 'zombie' ? 'rottenFlesh' : 'rawMeat';
  if (activeWorld.mode === 'survival' && !collectBlock(drop)) {
    notify('Inventory full; the drop was lost');
  } else {
    notify(activeWorld.mode === 'survival' ? `${blockLabels[drop]} collected` : `${mob.type.toUpperCase()} defeated`);
  }
}
function eatSelectedFood() {
  const slot = activeWorld.inventorySlots[selectedHotbarSlot];
  if (!slot || !itemKinds.includes(slot.kind)) return false;
  if (activeWorld.mode !== 'survival') return false;
  if (activeWorld.hunger >= 20) {
    notify('You are not hungry');
    return true;
  }
  activeWorld.hunger = Math.min(20, activeWorld.hunger + (slot.kind === 'rawMeat' ? 6 : 3));
  slot.count -= 1;
  if (!slot.count) activeWorld.inventorySlots[selectedHotbarSlot] = null;
  queueWorldSave();
  updateSurvivalHud();
  renderHotbar();
  notify('You ate and restored hunger');
  return true;
}
let activeBiome = null;
function updateExploration() {
  const x = Math.floor(player.x);
  const z = Math.floor(player.z);
  const biome = biomeAt(x, z, activeWorld.seed);
  document.querySelector('#coordinates').textContent = `${x}, ${z} · ${biome.label.toUpperCase()}`;
  if (biome.id !== activeBiome) {
    activeBiome = biome.id;
    const discovery = `biome:${biome.id}`;
    if (!activeWorld.discoveries.includes(discovery)) {
      activeWorld.discoveries.push(discovery);
      queueWorldSave();
      notify(`Discovered: ${biome.label}`);
    }
  }
  for (const landmark of activeLandmarks) {
    if (Math.hypot(player.x - landmark.x, player.z - landmark.z) > 5.5) continue;
    if (activeWorld.discoveries.includes(landmark.id)) continue;
    activeWorld.discoveries.push(landmark.id);
    queueWorldSave();
    notify(`${landmark.title} discovered · ${Math.min(activeWorld.discoveries.length, DISCOVERY_TOTAL)}/${DISCOVERY_TOTAL}`);
  }
}
function renderHotbar() {
  const hotbar = document.querySelector('#hotbar');
  hotbar.replaceChildren();
  for (let index = 0; index < HOTBAR_SIZE; index += 1) {
    const item = activeWorld.inventorySlots[index];
    const kind = item?.kind;
    const slot = document.createElement('button');
    slot.type = 'button';
    slot.className = `slot${index === selectedHotbarSlot ? ' selected' : ''}${kind ? '' : ' empty-slot'}`;
    slot.dataset.slotIndex = String(index);
    slot.setAttribute('aria-label', `Hotbar slot ${index + 1}${kind ? `, ${blockLabels[kind]}` : ', empty'}`);
    slot.title = `${index + 1} · ${kind ? blockLabels[kind] : 'Empty'}`;
    const number = document.createElement('small');
    number.textContent = index < 9 ? String(index + 1) : '';
    const count = document.createElement('span');
    count.className = 'slot-count';
    count.textContent = kind ? activeWorld.mode === 'creative' ? '∞' : String(item.count) : '';
    slot.append(number);
    if (kind) {
      const icon = document.createElement('span');
      icon.className = `block-icon ${kind}-icon`;
      slot.append(icon);
    }
    slot.append(count);
    slot.addEventListener('click', () => selectHotbar(index));
    hotbar.append(slot);
  }
}
function insertInventoryStack(stack) {
  let remaining = stack.count;
  for (const slot of activeWorld.inventorySlots) {
    if (slot?.kind !== stack.kind || slot.count >= STACK_SIZE) continue;
    const moved = Math.min(remaining, STACK_SIZE - slot.count);
    slot.count += moved;
    remaining -= moved;
    if (!remaining) return true;
  }
  for (let index = 0; index < INVENTORY_SIZE && remaining > 0; index += 1) {
    if (activeWorld.inventorySlots[index]) continue;
    const moved = Math.min(remaining, STACK_SIZE);
    activeWorld.inventorySlots[index] = { kind: stack.kind, count: moved };
    remaining -= moved;
  }
  return remaining === 0;
}
function hasInventorySpace(kind) {
  return activeWorld.inventorySlots.some((slot) => !slot || slot.kind === kind && slot.count < STACK_SIZE);
}
function collectBlock(kind) {
  if (!kind || activeWorld.mode === 'creative') return true;
  if (!insertInventoryStack({ kind, count: 1 })) return false;
  queueWorldSave();
  renderHotbar();
  if (!document.querySelector('#view-inventory').hidden) renderInventory();
  return true;
}
function useSelectedBlock() {
  if (activeWorld.mode === 'creative') return true;
  const item = activeWorld.inventorySlots[selectedHotbarSlot];
  if (!item || item.count < 1) {
    notify('Select a block from your inventory first');
    return false;
  }
  item.count -= 1;
  if (!item.count) activeWorld.inventorySlots[selectedHotbarSlot] = null;
  queueWorldSave();
  renderHotbar();
  return true;
}
function selectedBlockKind() {
  return activeWorld.inventorySlots[selectedHotbarSlot]?.kind ?? null;
}
function selectHotbar(index) {
  selectedHotbarSlot = (index + HOTBAR_SIZE) % HOTBAR_SIZE;
  renderHotbar();
}
function renderInventorySlot(container, index, hotbar = false) {
  const item = activeWorld.inventorySlots[index];
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `inventory-slot${item ? '' : ' empty-slot'}${hotbar && index === selectedHotbarSlot ? ' selected' : ''}`;
  button.dataset.inventorySlot = String(index);
  button.setAttribute('aria-label', item ? `${blockLabels[item.kind]}, ${activeWorld.mode === 'creative' ? 'unlimited' : item.count}` : `Empty slot ${index + 1}`);
  button.title = item ? `${blockLabels[item.kind]} × ${item.count}` : 'Empty slot';
  if (hotbar) {
    const number = document.createElement('small');
    number.textContent = String(index + 1);
    button.append(number);
  }
  if (item) {
    const icon = document.createElement('span');
    icon.className = `block-icon ${item.kind}-icon`;
    const count = document.createElement('span');
    count.className = 'slot-count';
    count.textContent = activeWorld.mode === 'creative' ? '∞' : String(item.count);
    button.append(icon, count);
  }
  button.addEventListener('click', () => moveInventoryStack(index));
  container.append(button);
}
function renderInventory() {
  const survival = activeWorld.mode === 'survival';
  document.querySelector('#inventory-kicker').textContent = survival ? 'SURVIVAL INVENTORY' : 'CREATIVE INVENTORY';
  document.querySelector('#inventory-title').textContent = survival ? 'Inventory' : 'Choose Your Blocks';
  document.querySelector('#survival-inventory').hidden = !survival;
  document.querySelector('#creative-inventory').hidden = survival;
  const mainGrid = document.querySelector('#main-inventory-grid');
  const hotbarGrid = document.querySelector('#inventory-hotbar');
  mainGrid.replaceChildren();
  hotbarGrid.replaceChildren();
  if (survival) {
    for (let index = HOTBAR_SIZE; index < INVENTORY_SIZE; index += 1) renderInventorySlot(mainGrid, index);
  } else {
    const catalog = document.querySelector('#creative-catalog');
    catalog.replaceChildren();
    for (const kind of blockKinds) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'inventory-slot';
      button.setAttribute('aria-label', `Add ${blockLabels[kind]} to selected hotbar slot`);
      button.title = blockLabels[kind];
      const icon = document.createElement('span');
      icon.className = `block-icon ${kind}-icon`;
      button.append(icon);
      button.addEventListener('click', () => {
        activeWorld.inventorySlots[selectedHotbarSlot] = { kind, count: 1 };
        queueWorldSave();
        renderHotbar();
        renderInventory();
        document.querySelector('#inventory-message').textContent = `${blockLabels[kind]} added to hotbar slot ${selectedHotbarSlot + 1}.`;
      });
      catalog.append(button);
    }
  }
  for (let index = 0; index < HOTBAR_SIZE; index += 1) renderInventorySlot(hotbarGrid, index, true);
  document.querySelector('#inventory-message').textContent = inventoryCursor
    ? `Carrying ${blockLabels[inventoryCursor.kind]} × ${inventoryCursor.count}. Choose a destination slot.`
    : survival ? 'Click a stack to pick it up, then choose a slot.' : `Choose a block for hotbar slot ${selectedHotbarSlot + 1}.`;
}
function moveInventoryStack(index) {
  if (activeWorld.mode !== 'survival') {
    selectHotbar(index);
    renderInventory();
    return;
  }
  if (index < HOTBAR_SIZE) selectedHotbarSlot = index;
  const slots = activeWorld.inventorySlots;
  const target = slots[index];
  if (!inventoryCursor) {
    if (!target) {
      renderHotbar();
      renderInventory();
      return;
    }
    inventoryCursor = { ...target };
    inventoryCursorOrigin = index;
    slots[index] = null;
  } else if (!target) {
    slots[index] = inventoryCursor;
    inventoryCursor = null;
    inventoryCursorOrigin = null;
  } else if (target.kind === inventoryCursor.kind && target.count < STACK_SIZE) {
    const moved = Math.min(inventoryCursor.count, STACK_SIZE - target.count);
    target.count += moved;
    inventoryCursor.count -= moved;
    if (!inventoryCursor.count) {
      inventoryCursor = null;
      inventoryCursorOrigin = null;
    }
  } else {
    slots[index] = inventoryCursor;
    inventoryCursor = target;
    inventoryCursorOrigin = index;
  }
  queueWorldSave();
  renderHotbar();
  renderInventory();
}
function returnInventoryCursor() {
  if (!inventoryCursor) return;
  const origin = inventoryCursorOrigin;
  if (origin !== null && !activeWorld.inventorySlots[origin]) {
    activeWorld.inventorySlots[origin] = inventoryCursor;
  } else if (!insertInventoryStack(inventoryCursor)) {
    throw new Error('Could not return the held inventory stack to its original world.');
  }
  inventoryCursor = null;
  inventoryCursorOrigin = null;
  queueWorldSave();
}
function openInventory() {
  if (!gameStarted) return;
  keys.clear();
  if (locked) {
    openingInventory = true;
    document.exitPointerLock();
  } else {
    showMenu('inventory');
    renderInventory();
  }
}
function closeInventory() {
  returnInventoryCursor();
  if (gameStarted) {
    showMenu('pause');
    enterWorld();
  } else {
    showMenu('main');
  }
}
function returnToSpawn() {
  player.x = activeWorld.spawn.x;
  player.z = activeWorld.spawn.z;
  player.y = findSpawnHeight(activeWorld);
  player.vy = 0;
  player.grounded = false;
  updateCamera();
  notify('Returned to world spawn');
}
function updateCamera() {
  camera.position.set(player.x, player.y + EYE_HEIGHT, player.z);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;
}
function collidesAt(x, feetY, z) {
  const minX = Math.floor(x - PLAYER_RADIUS);
  const maxX = Math.floor(x + PLAYER_RADIUS);
  const minY = Math.floor(feetY + 0.04);
  const maxY = Math.floor(feetY + PLAYER_HEIGHT - 0.04);
  const minZ = Math.floor(z - PLAYER_RADIUS);
  const maxZ = Math.floor(z + PLAYER_RADIUS);
  for (let bx = minX; bx <= maxX; bx += 1) {
    for (let by = minY; by <= maxY; by += 1) {
      for (let bz = minZ; bz <= maxZ; bz += 1) {
        if (getBlock(bx, by, bz)) return true;
      }
    }
  }
  return false;
}
function landingSurface(x, z, fromY, toY) {
  const minX = Math.floor(x - PLAYER_RADIUS);
  const maxX = Math.floor(x + PLAYER_RADIUS);
  const minZ = Math.floor(z - PLAYER_RADIUS);
  const maxZ = Math.floor(z + PLAYER_RADIUS);
  const startY = Math.floor(fromY + 0.001);
  const endY = Math.floor(toY - 0.001);
  let surface = null;
  for (let by = startY; by >= endY - 1; by -= 1) {
    const top = by + 1;
    if (top > fromY + 0.001 || top < toY - 0.001) continue;
    for (let bx = minX; bx <= maxX; bx += 1) {
      for (let bz = minZ; bz <= maxZ; bz += 1) {
        if (getBlock(bx, by, bz)) surface = surface === null ? top : Math.max(surface, top);
      }
    }
  }
  return surface;
}
function movePlayer(delta) {
  const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
  const strafe = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
  const moving = Math.hypot(forward, strafe);
  if (moving) {
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight')) ? 7.2 : 4.65;
    const f = forward / moving * speed * delta;
    const s = strafe / moving * speed * delta;
    const dx = -Math.sin(player.yaw) * f + Math.cos(player.yaw) * s;
    const dz = -Math.cos(player.yaw) * f - Math.sin(player.yaw) * s;
    if (!collidesAt(player.x + dx, player.y, player.z)) player.x += dx;
    if (!collidesAt(player.x, player.y, player.z + dz)) player.z += dz;
  }
  player.vy -= 22 * delta;
  let nextY = player.y + player.vy * delta;
  if (player.vy <= 0) {
    const surface = landingSurface(player.x, player.z, player.y, nextY);
    if (surface !== null) {
      player.y = surface;
      player.vy = 0;
      player.grounded = true;
      return;
    }
  }
  player.grounded = false;
  if (collidesAt(player.x, nextY, player.z)) {
    if (player.vy <= 0) {
      nextY = player.y;
    } else {
      player.vy = 0;
      nextY = player.y;
    }
  }
  player.y = nextY;
}

function updateTarget() {
  camera.getWorldDirection(cameraDirection);
  raycaster.set(camera.position, cameraDirection);
  const hits = raycaster.intersectObjects(worldMeshes, false);
  const mobHits = raycaster.intersectObjects(mobs.map((mob) => mob.group), true);
  const mobHit = mobHits.find((hit) => hit.object.userData.mob);
  if (mobHit && (!hits.length || mobHit.distance < hits[0].distance)) {
    targetMob = mobHit.object.userData.mob;
    targetHit = null;
    outline.visible = false;
    targetName.textContent = `${targetMob.type.toUpperCase()} · ${Math.max(0, targetMob.health)} HP`;
    return;
  }
  targetMob = null;
  if (!hits.length) {
    targetHit = null;
    outline.visible = false;
    targetName.textContent = `EXPLORE · ${Math.min(activeWorld.discoveries.length, DISCOVERY_TOTAL)}/${DISCOVERY_TOTAL} DISCOVERIES`;
    return;
  }
  const hit = hits[0];
  const point = hit.point.clone().addScaledVector(hit.face.normal, -0.01);
  const x = Math.floor(point.x);
  const y = Math.floor(point.y);
  const z = Math.floor(point.z);
  const kind = getBlock(x, y, z);
  if (!kind) {
    targetHit = null;
    outline.visible = false;
    return;
  }
  targetHit = { x, y, z, kind, normal: hit.face.normal.clone() };
  outline.position.set(x + 0.5, y + 0.5, z + 0.5);
  outline.visible = true;
  targetName.textContent = `${kind.toUpperCase()} · ${x}, ${y}, ${z}`;
}
function alterTarget(place) {
  if (!locked) return;
  if (!place && targetMob) {
    damageMob(targetMob);
    return;
  }
  if (place && eatSelectedFood()) return;
  if (!targetHit) return;
  if (!place) {
    if (activeWorld.mode === 'survival' && targetHit.kind === 'bedrock') {
      notify('Bedrock cannot be mined in survival');
      return;
    }
    const drops = {
      grass: 'dirt', dirt: 'dirt', stone: 'cobble', cobble: 'cobble', gravel: 'gravel',
      sand: 'sand', clay: 'clay', snow: 'snow', wood: 'wood', planks: 'planks',
      pineWood: 'pineWood', coal: 'coal', iron: 'iron', gold: 'gold', diamond: 'diamond',
      brick: 'brick', leaves: null, pineLeaves: null, glass: null, obsidian: 'obsidian', bedrock: null
    };
    const drop = drops[targetHit.kind];
    if (activeWorld.mode === 'survival' && drop && !hasInventorySpace(drop)) {
      notify('Inventory is full');
      return;
    }
    setBlock(targetHit.x, targetHit.y, targetHit.z, null);
    if (activeWorld.mode === 'survival') {
      if (drop) collectBlock(drop);
      notify(drop ? `${blockLabels[drop]} collected` : 'Nothing dropped');
    } else {
      notify(`${blockLabels[targetHit.kind]} broken`);
    }
  } else {
    const blockKind = selectedBlockKind();
    if (!blockKind || !blockKinds.includes(blockKind)) {
      notify('Choose a block from your inventory first');
      return;
    }
    const x = targetHit.x + Math.round(targetHit.normal.x);
    const y = targetHit.y + Math.round(targetHit.normal.y);
    const z = targetHit.z + Math.round(targetHit.normal.z);
    if (getBlock(x, y, z)) return;
    const intersectsPlayer = x + 1 > player.x - PLAYER_RADIUS && x < player.x + PLAYER_RADIUS &&
      z + 1 > player.z - PLAYER_RADIUS && z < player.z + PLAYER_RADIUS &&
      y + 1 > player.y && y < player.y + PLAYER_HEIGHT;
    if (intersectsPlayer) {
      notify('There is no room there');
      return;
    }
    if (!useSelectedBlock()) return;
    setBlock(x, y, z, blockKind);
    notify(`${blockLabels[blockKind]} placed`);
  }
  rebuildWorld();
}

function enterWorld() {
  try {
    const request = renderer.domElement.requestPointerLock();
    if (request && typeof request.catch === 'function') request.catch(() => showPointerError('Mouse control was denied. Click Play Selected World again to retry.'));
  } catch {
    showPointerError('Mouse control could not be enabled in this browser.');
  }
}
document.querySelector('#singleplayer-button').addEventListener('click', () => {
  renderWorldList();
  showMenu('worlds');
});
document.querySelector('#multiplayer-button').addEventListener('click', () => showMenu('multiplayer'));
document.querySelector('#options-button').addEventListener('click', () => openOptions('main'));
document.querySelector('#pause-options-button').addEventListener('click', () => openOptions('pause'));
document.querySelector('#options-back-button').addEventListener('click', () => showMenu(optionsReturnView));
document.querySelector('#create-world-button').addEventListener('click', () => openWorldSettings('create'));
document.querySelector('#edit-world-button').addEventListener('click', () => openWorldSettings('edit'));
document.querySelector('#world-settings-back').addEventListener('click', () => showMenu('worlds'));
document.querySelector('#cancel-world-settings-button').addEventListener('click', () => showMenu('worlds'));
document.querySelector('#random-seed-button').addEventListener('click', () => {
  document.querySelector('#world-seed-input').value = String(Math.floor(Math.random() * 2_000_000_000));
});
document.querySelector('#world-settings-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = document.querySelector('#world-name-input').value.trim();
  const seed = Number(document.querySelector('#world-seed-input').value.trim());
  const mode = document.querySelector('#world-mode-input').value;
  const status = document.querySelector('#world-settings-message');
  if (!name || !Number.isSafeInteger(seed) || !['creative', 'survival'].includes(mode)) {
    status.textContent = 'Enter a world name and a whole-number seed.';
    return;
  }
  let world;
  if (event.currentTarget.dataset.mode === 'edit') {
    world = worlds.find((item) => item.id === selectedWorldId);
    if (!world) {
      status.textContent = 'Select a world before editing it.';
      return;
    }
    if (world.seed !== seed) world.discoveries = [];
    Object.assign(world, { name, seed, mode });
  } else {
    world = {
      id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      name,
      seed,
      mode,
      health: 20,
      hunger: 20,
      edits: {},
      inventorySlots: initialInventory(mode),
      discoveries: [],
      spawn: { x: 0.5, z: 0.5 }
    };
    worlds.push(world);
    selectedWorldId = world.id;
  }
  if (world.id === activeWorld.id) activateWorld(world);
  saveWorlds();
  renderWorldList();
  document.querySelector('#world-message').textContent = `${world.name} settings saved.`;
  showMenu('worlds');
});
document.querySelector('#delete-world-button').addEventListener('click', () => {
  if (worlds.length <= 1) return;
  const selected = worlds.find((world) => world.id === selectedWorldId);
  if (!selected) return;
  document.querySelector('#delete-world-title').textContent = `Delete "${selected.name}"?`;
  document.querySelector('#delete-world-dialog').showModal();
});
document.querySelector('#cancel-delete-world').addEventListener('click', () => document.querySelector('#delete-world-dialog').close());
document.querySelector('#confirm-delete-world').addEventListener('click', () => {
  if (worlds.length <= 1) return;
  const deletedId = selectedWorldId;
  worlds = worlds.filter((world) => world.id !== deletedId);
  selectedWorldId = worlds[0].id;
  if (activeWorld.id === deletedId) activateWorld(worlds[0]);
  saveWorlds();
  renderWorldList();
  document.querySelector('#world-list .selected')?.focus();
  document.querySelector('#delete-world-dialog').close();
  document.querySelector('#world-message').textContent = 'World deleted.';
});
document.querySelector('#play-world-button').addEventListener('click', () => {
  const selected = worlds.find((world) => world.id === selectedWorldId);
  if (!selected) return;
  if (selected.id !== activeWorld.id) activateWorld(selected);
  if (!gameStarted && mobs.length === 0) resetMobs();
  gameStarted = true;
  enterWorld();
});
document.querySelector('#resume-button').addEventListener('click', enterWorld);
document.querySelector('#open-inventory-button').addEventListener('click', openInventory);
document.querySelector('#inventory-close-button').addEventListener('click', closeInventory);
document.querySelector('#set-spawn-button').addEventListener('click', () => {
  activeWorld.spawn = {
    x: THREE.MathUtils.clamp(Math.floor(player.x) + 0.5, -WORLD_RADIUS + 0.5, WORLD_RADIUS - 0.5),
    z: THREE.MathUtils.clamp(Math.floor(player.z) + 0.5, -WORLD_RADIUS + 0.5, WORLD_RADIUS - 0.5)
  };
  queueWorldSave();
  document.querySelector('#pause-message').textContent = 'World spawn updated.';
});
document.querySelector('#title-button').addEventListener('click', () => {
  gameStarted = false;
  keys.clear();
  if (locked) document.exitPointerLock();
  showMenu('main');
});
document.querySelectorAll('[data-back]').forEach((button) => {
  button.addEventListener('click', () => showMenu(button.dataset.back));
});
document.querySelector('#quit-button').addEventListener('click', () => {
  document.querySelector('#menu-message').textContent = 'Close this browser tab to leave Wildblock.';
});
document.querySelector('#copy-address-button').addEventListener('click', async () => {
  const status = document.querySelector('#copy-status');
  try {
    await navigator.clipboard.writeText(document.querySelector('#server-address').value);
    status.textContent = 'Server address copied.';
  } catch {
    status.textContent = 'Copy is unavailable here; select and copy the address manually.';
  }
});
sensitivitySlider.addEventListener('input', () => {
  mouseSensitivity = Number(sensitivitySlider.value) / 100;
  document.querySelector('#sensitivity-value').value = `${sensitivitySlider.value}%`;
  localStorage.setItem('wildblock.mouseSensitivity', String(mouseSensitivity));
});
fovSlider.addEventListener('input', () => {
  fieldOfView = Number(fovSlider.value);
  camera.fov = fieldOfView;
  camera.updateProjectionMatrix();
  document.querySelector('#fov-value').value = `${fieldOfView}°`;
  localStorage.setItem('wildblock.fov', String(fieldOfView));
});
distanceSlider.addEventListener('input', () => {
  renderDistance = Number(distanceSlider.value);
  scene.fog.near = Math.min(36, renderDistance * 0.35);
  scene.fog.far = renderDistance;
  document.querySelector('#render-distance-value').value = `${renderDistance} blocks`;
  localStorage.setItem('wildblock.renderDistance', String(renderDistance));
});
invertMouseToggle.addEventListener('change', () => {
  invertMouseY = invertMouseToggle.checked;
  localStorage.setItem('wildblock.invertMouseY', String(invertMouseY));
});
document.querySelector('#pause-button').addEventListener('click', () => {
  if (locked) document.exitPointerLock();
  else if (gameStarted) enterWorld();
  else showMenu('main');
});
renderer.domElement.addEventListener('click', () => {
  if (!locked && gameStarted) enterWorld();
});
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === renderer.domElement;
  document.body.classList.toggle('in-world', locked);
  titleScreen.classList.toggle('hidden', locked);
  crosshair.classList.toggle('active', locked);
  document.querySelector('#hint').classList.toggle('active', locked);
  document.querySelector('#pause-button').textContent = locked ? 'Ⅱ' : '▶';
  if (locked) {
    notify('Explore the world');
  } else {
    keys.clear();
    if (openingInventory) {
      openingInventory = false;
      showMenu('inventory');
      renderInventory();
    } else {
      showMenu(gameStarted ? 'pause' : 'main');
    }
  }
});
document.addEventListener('mousemove', (event) => {
  if (!locked) return;
  player.yaw -= event.movementX * 0.0022 * mouseSensitivity;
  const verticalDirection = invertMouseY ? 1 : -1;
  player.pitch = THREE.MathUtils.clamp(player.pitch + event.movementY * 0.0022 * mouseSensitivity * verticalDirection, -1.48, 1.48);
});
document.addEventListener('keydown', (event) => {
  if (!locked) {
    if (!document.querySelector('#view-inventory').hidden && (event.code === 'Escape' || event.code === 'KeyE')) {
      event.preventDefault();
      closeInventory();
    }
    return;
  }
  if (event.code === 'KeyE') {
    event.preventDefault();
    openInventory();
    return;
  }
  keys.add(event.code);
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  if (event.code === 'Space' && locked && player.grounded) {
    player.vy = 8.1;
    player.grounded = false;
  }
  if (/^Digit[1-9]$/.test(event.code)) selectHotbar(Number(event.code.at(-1)) - 1);
});
document.addEventListener('keyup', (event) => keys.delete(event.code));
document.addEventListener('wheel', (event) => {
  if (!locked || !event.deltaY) return;
  event.preventDefault();
  selectHotbar(selectedHotbarSlot + (event.deltaY > 0 ? 1 : -1));
}, { passive: false });
document.addEventListener('mousedown', (event) => {
  if (event.button === 0) alterTarget(false);
  if (event.button === 2) alterTarget(true);
});
document.addEventListener('contextmenu', (event) => event.preventDefault());
renderWorldList();
renderHotbar();
updateWorldHud();

function animate(now) {
  const delta = Math.min((now - lastFrame) / 1000, 0.1);
  lastFrame = now;
  if (locked) {
    physicsAccumulator = Math.min(physicsAccumulator + delta, 0.1);
    while (physicsAccumulator >= PHYSICS_STEP) {
      movePlayer(PHYSICS_STEP);
      physicsAccumulator -= PHYSICS_STEP;
    }
    if (player.y < -16) returnToSpawn();
    if (gameStarted) {
      updateDayNight(delta);
      updateSurvival(delta);
      updateMobs(delta);
    }
    updateCamera();
    updateTarget();
    updateExploration();
  } else {
    physicsAccumulator = 0;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
updateCamera();
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
  renderer.setSize(window.innerWidth, window.innerHeight);
});
