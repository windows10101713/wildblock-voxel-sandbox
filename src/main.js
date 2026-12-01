import * as THREE from 'three';
import './style.css';

const gameRoot = document.querySelector('#game');
const scene = new THREE.Scene();
const daySkyColor = new THREE.Color(0xb9e0e9);
const nightSkyColor = new THREE.Color(0x19263a);
scene.background = daySkyColor.clone();
scene.fog = new THREE.Fog(daySkyColor, 28, 76);

const camera = new THREE.PerspectiveCamera(74, window.innerWidth / window.innerHeight, 0.1, 320);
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

const blockKinds = ['grass', 'dirt', 'stone', 'cobble', 'gravel', 'sand', 'clay', 'snow', 'wood', 'planks', 'brick', 'glass', 'glassPane', 'leaves', 'coal', 'copper', 'iron', 'gold', 'diamond', 'pineWood', 'pineLeaves', 'obsidian', 'bedrock', 'water', 'lava', 'craftingTable', 'furnace', 'bed', 'door', 'trapdoor', 'fence', 'fenceGate', 'stairs', 'slab', 'torch'];
const worldBlockKinds = new Set([...blockKinds, 'doorTop', 'doorOpen', 'doorTopOpen', 'trapdoorOpen', 'fenceGateOpen']);
const itemKinds = ['rawMeat', 'rottenFlesh', 'berries', 'wool', 'bone', 'feather', 'leather', 'sticks', 'ironIngot', 'goldIngot', 'copperIngot', 'woodenPickaxe', 'stonePickaxe', 'ironPickaxe', 'diamondPickaxe', 'woodenSword', 'stoneSword'];
const foodKinds = new Set(['rawMeat', 'rottenFlesh', 'berries']);
const inventoryKinds = new Set([...blockKinds, ...itemKinds]);
const toolMaxDurability = { woodenPickaxe: 60, stonePickaxe: 132, ironPickaxe: 251, diamondPickaxe: 1562, woodenSword: 60, stoneSword: 132 };
const itemDetails = {
  rawMeat: { group: 'food', category: 'FOOD · RAW', type: 'Cook before eating', description: 'Restores hunger, but cooked food is safer and more filling.' },
  rottenFlesh: { group: 'food', category: 'FOOD · RISKY', type: 'Zombie drop', description: 'A poor emergency meal that restores only a little hunger.' },
  berries: { group: 'food', category: 'FOOD · FORAGED', type: 'Forest harvest', description: 'Wild berries are light, quick food found among the leaves.' },
  wool: { group: 'drop', category: 'CREATURE DROP', type: 'Sheep fleece', description: 'Soft fleece used to make a bed.' },
  bone: { group: 'drop', category: 'CREATURE DROP', type: 'Skeleton drop', description: 'A hard relic left behind by a defeated skeleton.' },
  feather: { group: 'drop', category: 'CREATURE DROP', type: 'Chicken drop', description: 'A soft feather left behind by a chicken.' },
  leather: { group: 'material', category: 'CREATURE DROP', type: 'Cow hide', description: 'Tough hide gathered from cattle.' },
  sticks: { group: 'material', category: 'CRAFTING MATERIAL', type: 'Wood component', description: 'A simple handle used in tools and weapons.' },
  ironIngot: { group: 'metal', category: 'REFINED METAL', type: 'Iron', description: 'Smelt iron ore with coal before crafting sturdy gear.' },
  goldIngot: { group: 'metal', category: 'REFINED METAL', type: 'Gold', description: 'A bright, soft metal refined from deep gold ore.' },
  copperIngot: { group: 'metal', category: 'REFINED METAL', type: 'Copper', description: 'A warm-toned metal refined from copper ore.' },
  woodenPickaxe: { group: 'tool', category: 'GATHERING TOOL', type: 'Mining tier I', description: 'A basic pickaxe for stone and common ore.' },
  stonePickaxe: { group: 'tool', category: 'GATHERING TOOL', type: 'Mining tier II', description: 'A stronger pickaxe for iron and deeper resources.' },
  ironPickaxe: { group: 'tool', category: 'GATHERING TOOL', type: 'Mining tier III', description: 'A durable pickaxe that can break precious ore.' },
  diamondPickaxe: { group: 'tool', category: 'GATHERING TOOL', type: 'Mining tier IV', description: 'The strongest pickaxe currently available.' },
  woodenSword: { group: 'tool', category: 'WEAPON', type: 'Damage 4', description: 'A simple weapon for defending yourself from hostile mobs.' },
  stoneSword: { group: 'tool', category: 'WEAPON', type: 'Damage 6', description: 'A heavier weapon that hits harder than wood.' }
};
const blockLabels = {
  grass: 'Grass', dirt: 'Dirt', stone: 'Stone', cobble: 'Cobblestone', gravel: 'Gravel',
  sand: 'Sand', clay: 'Clay', snow: 'Snow', wood: 'Log', planks: 'Planks',
  brick: 'Brick', glass: 'Glass', leaves: 'Leaves', coal: 'Coal Ore', iron: 'Iron Ore',
  copper: 'Copper Ore', gold: 'Gold Ore', diamond: 'Diamond Ore', pineWood: 'Pine Log', pineLeaves: 'Pine Leaves',
  obsidian: 'Obsidian', bedrock: 'Bedrock', rawMeat: 'Raw Meat', rottenFlesh: 'Rotten Flesh',
  berries: 'Wild Berries', wool: 'Wool', bone: 'Bone', feather: 'Feather', leather: 'Leather', sticks: 'Sticks', ironIngot: 'Iron Ingot', goldIngot: 'Gold Ingot', copperIngot: 'Copper Ingot',
  woodenPickaxe: 'Wooden Pickaxe', stonePickaxe: 'Stone Pickaxe',
  ironPickaxe: 'Iron Pickaxe', diamondPickaxe: 'Diamond Pickaxe',
  woodenSword: 'Wooden Sword', stoneSword: 'Stone Sword',
  water: 'Water', lava: 'Lava', craftingTable: 'Crafting Table', furnace: 'Furnace', bed: 'Bed',
  glassPane: 'Glass Pane', door: 'Wooden Door', doorTop: 'Wooden Door', doorOpen: 'Wooden Door (Open)', doorTopOpen: 'Wooden Door (Open)',
  trapdoor: 'Wooden Trapdoor', trapdoorOpen: 'Wooden Trapdoor (Open)', fence: 'Oak Fence', fenceGate: 'Oak Fence Gate',
  fenceGateOpen: 'Oak Fence Gate (Open)', stairs: 'Wooden Stairs', slab: 'Wooden Slab', torch: 'Torch'
};
const categories = ['grassTop', 'grassSide', 'dirt', 'stone', 'wood', 'bark', 'leaves', 'pineWood', 'pineBark', 'pineLeaves', 'cobble', 'gravel', 'sand', 'clay', 'snow', 'planks', 'brick', 'glass', 'glassPane', 'door', 'trapdoor', 'fence', 'fenceGate', 'coal', 'copper', 'iron', 'gold', 'diamond', 'obsidian', 'bedrock', 'water', 'lava', 'craftingTable', 'furnace', 'bed', 'torch'];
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
  copper: () => 'copper',
  iron: () => 'iron',
  gold: () => 'gold',
  diamond: () => 'diamond',
  obsidian: () => 'obsidian',
  bedrock: () => 'bedrock',
  water: () => 'water',
  lava: () => 'lava',
  craftingTable: () => 'craftingTable',
  furnace: () => 'furnace',
  bed: () => 'bed',
  glassPane: () => 'glassPane',
  door: () => 'door',
  doorTop: () => 'door',
  doorOpen: () => 'door',
  doorTopOpen: () => 'door',
  trapdoor: () => 'trapdoor',
  trapdoorOpen: () => 'trapdoor',
  fence: () => 'fence',
  fenceGate: () => 'fenceGate',
  fenceGateOpen: () => 'fenceGate',
  stairs: () => 'planks',
  slab: () => 'planks',
  torch: () => 'torch'
};
const WORLD_RADIUS = 96;
const DEFAULT_NEW_WORLD_RADIUS = 128;
const WORLD_RADII = [80, 96, 112, 128, 160];
const DISCOVERY_TOTAL = 16;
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
  glassPane(x, y, n) {
    const glint = (x + y) % 11 < 2;
    return [...(glint ? hex(0xf6ffff) : hex(0x9acbd2)), glint ? 230 : 130 + Math.round(n.random() * 20)];
  },
  door(x, y, n) {
    if (x < 3 || x > 28 || y < 2 || y > 29) return hex(0x50331e);
    if (x % 8 < 1 || y % 10 < 1) return hex(0x684326);
    if (x > 21 && x < 25 && y > 14 && y < 19) return hex(0xd0a348);
    return mix(hex(0x98633a), hex(0xc08a4d), n.fbm(x / 8, y / 12));
  },
  trapdoor(x, y, n) {
    const border = x < 4 || x > 27 || y < 4 || y > 27;
    const slat = x % 7 < 2;
    return border ? hex(0x57391f) : slat ? hex(0x6d4828) : mix(hex(0x99693d), hex(0xc18a4d), n.random());
  },
  fence(x, y, n) {
    return y % 10 < 2 || x % 9 < 2 ? hex(0x76502f) : mix(hex(0x9e7042), hex(0xc4975c), n.fbm(x / 8, y / 8));
  },
  fenceGate(x, y, n) {
    return y % 9 < 2 || x < 4 || x > 27 ? hex(0x624125) : mix(hex(0xa07343), hex(0xc39455), n.fbm(x / 9, y / 8));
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
  copper(x, y, n) {
    const base = mix(hex(0x666a69), hex(0x92928d), n.fbm(x / TEX, y / TEX));
    return n.random() > 0.76 ? mix(base, hex(0xc87945), 0.85) : base;
  },
  obsidian(x, y, n) {
    return mix(hex(0x171421), hex(0x49365d), n.fbm(x / TEX, y / TEX));
  },
  bedrock(x, y, n) {
    return n.random() > 0.5 ? hex(0x292c2c) : hex(0x474947);
  },
  water(x, y, n) {
    const wave = Math.sin((x + y * 0.4) * 0.75) * 0.5 + n.random() * 0.5;
    return [...mix(hex(0x236f9f), hex(0x79d4e5), wave), 170];
  },
  lava(x, y, n) {
    const hot = n.random() > 0.72;
    return hot ? hex(0xffc247) : mix(hex(0xb72d12), hex(0xf05a19), n.fbm(x / 8, y / 8));
  },
  craftingTable(x, y, n) {
    const edge = x < 5 || x > 26 || y < 5 || y > 26;
    const grid = x % 8 < 1 || y % 8 < 1;
    return edge ? hex(0x684526) : grid ? hex(0x4e3822) : mix(hex(0xa2743f), hex(0xc09251), n.random());
  },
  furnace(x, y, n) {
    const opening = x > 8 && x < 24 && y > 13 && y < 28;
    return opening ? (n.random() > 0.45 ? hex(0xf28a25) : hex(0x502416)) : mix(hex(0x626765), hex(0x888d89), n.random());
  },
  bed(x, y, n) {
    return y < 9 ? hex(0x6a462d) : mix(hex(0x9f3145), hex(0xe2767a), n.fbm(x / 8, y / 8));
  },
  torch(x, y, n) {
    if (y < 6) return mix(hex(0x8c4c22), hex(0xc17a34), n.random());
    if (y > 22 || x < 8 || x > 23) return mix(hex(0xff9a27), hex(0xffec83), n.random());
    return mix(hex(0xff6a18), hex(0xffd24b), n.fbm(x / 6, y / 5));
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
  transparent: category === 'leaves' || category === 'pineLeaves' || category === 'glass' || category === 'glassPane' || category === 'water',
  opacity: category === 'water' ? 0.72 : 1,
  depthWrite: category !== 'water',
  emissive: category === 'lava' ? 0xff3c00 : category === 'torch' ? 0xffaa43 : 0x000000,
  emissiveIntensity: category === 'lava' ? 0.35 : category === 'torch' ? 0.75 : 0,
  alphaTest: category === 'leaves' || category === 'pineLeaves' ? 0.5 : category === 'glass' || category === 'glassPane' || category === 'water' ? 0.08 : 0,
  side: THREE.DoubleSide
}));

const WORLD_STORAGE_KEY = 'wildblock.worlds.v1';
const ACTIVE_WORLD_KEY = 'wildblock.activeWorld';
const LAN_SESSION_STORAGE_KEY = 'wildblock.lanSession.v1';
const INVENTORY_SIZE = 36;
const HOTBAR_SIZE = 9;
const STACK_SIZE = 64;
const craftRecipes = [
  { id: 'planks-wood', label: 'Planks', output: 'planks', count: 4, gridSize: 2, pattern: ['wood', null, null, null], ingredients: [{ kind: 'wood', count: 1 }] },
  { id: 'planks-pine', label: 'Pine Planks', output: 'planks', count: 4, gridSize: 2, pattern: ['pineWood', null, null, null], ingredients: [{ kind: 'pineWood', count: 1 }] },
  { id: 'sticks', label: 'Sticks', output: 'sticks', count: 4, gridSize: 2, patterns: [['planks', null, 'planks', null], ['planks', 'planks', null, null]], ingredients: [{ kind: 'planks', count: 2 }] },
  { id: 'torch', label: 'Torches', output: 'torch', count: 4, gridSize: 2, pattern: ['coal', null, 'sticks', null], ingredients: [{ kind: 'coal', count: 1 }, { kind: 'sticks', count: 1 }] },
  { id: 'crafting-table', label: 'Crafting Table', output: 'craftingTable', count: 1, gridSize: 2, pattern: ['planks', 'planks', 'planks', 'planks'], ingredients: [{ kind: 'planks', count: 4 }] },
  { id: 'furnace', label: 'Furnace', output: 'furnace', count: 1, gridSize: 3, station: 'craftingTable', pattern: ['cobble', 'cobble', 'cobble', 'cobble', null, 'cobble', 'cobble', 'cobble', 'cobble'], ingredients: [{ kind: 'cobble', count: 8 }] },
  { id: 'bed', label: 'Bed', output: 'bed', count: 1, gridSize: 3, station: 'craftingTable', pattern: ['wool', 'wool', 'wool', 'planks', 'planks', 'planks', null, null, null], ingredients: [{ kind: 'wool', count: 3 }, { kind: 'planks', count: 3 }] },
  { id: 'door', label: 'Wooden Door', output: 'door', count: 1, gridSize: 3, station: 'craftingTable', pattern: ['planks', 'planks', null, 'planks', 'planks', null, 'planks', 'planks', null], ingredients: [{ kind: 'planks', count: 6 }] },
  { id: 'trapdoor', label: 'Wooden Trapdoor', output: 'trapdoor', count: 1, gridSize: 2, pattern: ['planks', 'planks', 'planks', 'planks'], ingredients: [{ kind: 'planks', count: 4 }] },
  { id: 'glass-pane', label: 'Glass Panes', output: 'glassPane', count: 6, gridSize: 3, station: 'craftingTable', pattern: [null, null, null, 'glass', 'glass', 'glass', null, null, null], ingredients: [{ kind: 'glass', count: 3 }] },
  { id: 'fence', label: 'Oak Fence', output: 'fence', count: 3, gridSize: 3, station: 'craftingTable', pattern: ['planks', 'sticks', 'planks', 'planks', 'sticks', 'planks', null, null, null], ingredients: [{ kind: 'planks', count: 4 }, { kind: 'sticks', count: 2 }] },
  { id: 'fence-gate', label: 'Oak Fence Gate', output: 'fenceGate', count: 1, gridSize: 3, station: 'craftingTable', pattern: ['sticks', 'planks', 'sticks', 'sticks', 'planks', 'sticks', null, null, null], ingredients: [{ kind: 'planks', count: 2 }, { kind: 'sticks', count: 4 }] },
  { id: 'stairs', label: 'Wooden Stairs', output: 'stairs', count: 4, gridSize: 3, station: 'craftingTable', pattern: ['planks', null, null, 'planks', 'planks', null, 'planks', 'planks', 'planks'], ingredients: [{ kind: 'planks', count: 6 }] },
  { id: 'slab', label: 'Wooden Slabs', output: 'slab', count: 6, gridSize: 3, station: 'craftingTable', pattern: ['planks', 'planks', 'planks', null, null, null, null, null, null], ingredients: [{ kind: 'planks', count: 3 }] },
  { id: 'wooden-pickaxe', label: 'Wooden Pickaxe', output: 'woodenPickaxe', count: 1, gridSize: 3, station: 'craftingTable', pattern: ['planks', 'planks', 'planks', null, 'sticks', null, null, 'sticks', null], ingredients: [{ kind: 'planks', count: 3 }, { kind: 'sticks', count: 2 }] },
  { id: 'stone-pickaxe', label: 'Stone Pickaxe', output: 'stonePickaxe', count: 1, gridSize: 3, station: 'craftingTable', pattern: ['cobble', 'cobble', 'cobble', null, 'sticks', null, null, 'sticks', null], ingredients: [{ kind: 'cobble', count: 3 }, { kind: 'sticks', count: 2 }] },
  { id: 'iron-pickaxe', label: 'Iron Pickaxe', output: 'ironPickaxe', count: 1, gridSize: 3, station: 'craftingTable', pattern: ['ironIngot', 'ironIngot', 'ironIngot', null, 'sticks', null, null, 'sticks', null], ingredients: [{ kind: 'ironIngot', count: 3 }, { kind: 'sticks', count: 2 }] },
  { id: 'diamond-pickaxe', label: 'Diamond Pickaxe', output: 'diamondPickaxe', count: 1, gridSize: 3, station: 'craftingTable', pattern: ['diamond', 'diamond', 'diamond', null, 'sticks', null, null, 'sticks', null], ingredients: [{ kind: 'diamond', count: 3 }, { kind: 'sticks', count: 2 }] },
  { id: 'wooden-sword', label: 'Wooden Sword', output: 'woodenSword', count: 1, gridSize: 3, station: 'craftingTable', pattern: [null, 'planks', null, null, 'planks', null, null, 'sticks', null], ingredients: [{ kind: 'planks', count: 2 }, { kind: 'sticks', count: 1 }] },
  { id: 'stone-sword', label: 'Stone Sword', output: 'stoneSword', count: 1, gridSize: 3, station: 'craftingTable', pattern: [null, 'cobble', null, null, 'cobble', null, null, 'sticks', null], ingredients: [{ kind: 'cobble', count: 2 }, { kind: 'sticks', count: 1 }] }
];
const smeltingRecipes = [
  { id: 'iron', label: 'Smelt Iron Ore', input: 'iron', output: 'ironIngot' },
  { id: 'gold', label: 'Smelt Gold Ore', input: 'gold', output: 'goldIngot' },
  { id: 'copper', label: 'Smelt Copper Ore', input: 'copper', output: 'copperIngot' },
  { id: 'glass', label: 'Smelt Sand', input: 'sand', output: 'glass' }
];
function emptyInventory() {
  return Array(INVENTORY_SIZE).fill(null);
}
function emptyCraftingGrid() {
  return Array(9).fill(null);
}
function initialInventory(mode) {
  const slots = emptyInventory();
  if (mode === 'creative') {
    blockKinds.slice(0, HOTBAR_SIZE).forEach((kind, index) => {
      slots[index] = { kind, count: 1 };
    });
    window.addEventListener('pagehide', () => {
      clearTimeout(saveTimer);
      saveWorlds();
      clearTimeout(diskSaveTimer);
      diskSaveTimer = null;
      void flushDiskSaves();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        saveWorlds();
        clearTimeout(diskSaveTimer);
        diskSaveTimer = null;
        void flushDiskSaves();
      }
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
  return { id: 'the-green', name: 'The Green', seed: 20240607, mode: 'creative', difficulty: 'normal', radius: WORLD_RADIUS, timeOfDay: 0.28, health: 20, hunger: 20, experience: 0, toolDurability: {}, edits: {}, fluidLevels: {}, inventorySlots: initialInventory('creative'), craftingGrid: emptyCraftingGrid(), discoveries: [], spawn: { x: 0.5, z: 0.5 }, playerPosition: null, updatedAt: 0 };
}
function parseWorlds(saved) {
  if (!saved) return [makeDefaultWorld()];
  const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new TypeError('World list is not an array.');
    const valid = parsed.filter((world) => world && typeof world.id === 'string' && typeof world.name === 'string' && Number.isSafeInteger(world.seed))
      .map((world) => {
        const edits = {};
        if (world.edits && typeof world.edits === 'object' && !Array.isArray(world.edits)) {
          for (const [key, kind] of Object.entries(world.edits)) {
            if (/^-?\d+,-?\d+,-?\d+$/.test(key) && (kind === null || worldBlockKinds.has(kind))) edits[key] = kind;
          }
        }
        const mode = world.mode === 'survival' ? 'survival' : 'creative';
        const health = Number.isFinite(world.health) ? THREE.MathUtils.clamp(world.health, 0, 20) : 20;
        const hunger = Number.isFinite(world.hunger) ? THREE.MathUtils.clamp(world.hunger, 0, 20) : 20;
        const experience = Number.isSafeInteger(world.experience) ? THREE.MathUtils.clamp(world.experience, 0, 1_000_000) : 0;
        const toolDurability = {};
        if (world.toolDurability && typeof world.toolDurability === 'object' && !Array.isArray(world.toolDurability)) {
          for (const [kind, durability] of Object.entries(world.toolDurability)) {
            if (Object.hasOwn(toolMaxDurability, kind) && Number.isSafeInteger(durability) && durability > 0) {
              toolDurability[kind] = Math.min(durability, toolMaxDurability[kind]);
            }
          }
        }
        const difficulty = ['peaceful', 'normal', 'hard'].includes(world.difficulty) ? world.difficulty : 'normal';
        const radius = WORLD_RADII.includes(world.radius) ? world.radius : WORLD_RADIUS;
        const timeOfDay = Number.isFinite(world.timeOfDay) ? ((world.timeOfDay % 1) + 1) % 1 : 0.28;
        const inventorySlots = loadInventory(world, mode);
        const craftingGrid = Array.isArray(world.craftingGrid)
          ? Array.from({ length: 9 }, (_, index) => {
            const slot = world.craftingGrid[index];
            return slot && inventoryKinds.has(slot.kind) && Number.isSafeInteger(slot.count) && slot.count > 0
              ? { kind: slot.kind, count: Math.min(slot.count, STACK_SIZE) }
              : null;
          })
          : emptyCraftingGrid();
        const fluidLevels = {};
        if (world.fluidLevels && typeof world.fluidLevels === 'object' && !Array.isArray(world.fluidLevels)) {
          for (const [key, level] of Object.entries(world.fluidLevels)) {
            if (/^-?\d+,-?\d+,-?\d+$/.test(key) && Number.isSafeInteger(level) && level >= 0 && level <= 7) fluidLevels[key] = level;
          }
        }
        const discoveries = Array.isArray(world.discoveries)
          ? [...new Set(world.discoveries.filter((item) => typeof item === 'string').map((item) => item.slice(0, 64)))].slice(0, DISCOVERY_TOTAL)
          : [];
        const spawn = world.spawn && Number.isFinite(world.spawn.x) && Number.isFinite(world.spawn.z)
          ? { x: THREE.MathUtils.clamp(world.spawn.x, -radius + 0.5, radius - 0.5), z: THREE.MathUtils.clamp(world.spawn.z, -radius + 0.5, radius - 0.5) }
          : { x: 0.5, z: 0.5 };
        const playerPosition = world.playerPosition && ['x', 'y', 'z', 'yaw', 'pitch'].every((key) => Number.isFinite(world.playerPosition[key]))
          ? {
            x: THREE.MathUtils.clamp(world.playerPosition.x, -radius + 0.5, radius - 0.5),
            y: THREE.MathUtils.clamp(world.playerPosition.y, 0, 66),
            z: THREE.MathUtils.clamp(world.playerPosition.z, -radius + 0.5, radius - 0.5),
            yaw: world.playerPosition.yaw,
            pitch: THREE.MathUtils.clamp(world.playerPosition.pitch, -1.48, 1.48)
          }
          : null;
        return {
          id: world.id,
          name: world.name.slice(0, 32),
          seed: world.seed,
          mode,
          difficulty,
          radius,
          timeOfDay,
          health,
          hunger,
          experience,
          toolDurability,
          edits,
          fluidLevels,
          inventorySlots,
          craftingGrid,
          discoveries,
          spawn,
          playerPosition,
          updatedAt: Number.isSafeInteger(world.updatedAt) && world.updatedAt > 0 ? world.updatedAt : 0
        };
      });
  return valid.length ? valid : [makeDefaultWorld()];
}
function loadWorlds() {
  try {
    return parseWorlds(localStorage.getItem(WORLD_STORAGE_KEY));
  } catch (error) {
    console.error('Could not load saved worlds:', error);
    return [makeDefaultWorld()];
  }
}
let worlds = loadWorlds();
let activeWorldId = localStorage.getItem(ACTIVE_WORLD_KEY);
let activeWorld = worlds.find((world) => world.id === activeWorldId) ?? worlds[0];
let selectedWorldId = activeWorld.id;
let worldGenerated = false;
let saveTimer;
let diskSaveTimer;
let diskSaveRunning = false;
const diskSaveOperations = [];
function setWorldStorageMessage(message) {
  const status = document.querySelector('#world-message');
  if (status) status.textContent = message;
}
function scheduleDiskSave() {
  if (diskSaveTimer) return;
  diskSaveTimer = setTimeout(() => {
    diskSaveTimer = null;
    void flushDiskSaves();
  }, 800);
}
function queueDiskSave(world) {
  let snapshot;
  try {
    snapshot = JSON.parse(JSON.stringify(world));
  } catch (error) {
    setWorldStorageMessage(`Could not prepare "${world.name}" for disk save: ${error.message}`);
    return;
  }
  let lastOperation = -1;
  for (let index = diskSaveOperations.length - 1; index >= 0; index -= 1) {
    if (diskSaveOperations[index].id === world.id) {
      lastOperation = index;
      break;
    }
  }
  const operation = { type: 'save', id: world.id, world: snapshot };
  if (lastOperation >= 0 && diskSaveOperations[lastOperation].type === 'save') {
    diskSaveOperations[lastOperation] = operation;
  } else {
    diskSaveOperations.push(operation);
  }
  scheduleDiskSave();
}
function queueDiskDelete(id) {
  for (let index = diskSaveOperations.length - 1; index >= 0; index -= 1) {
    if (diskSaveOperations[index].id === id) diskSaveOperations.splice(index, 1);
  }
  diskSaveOperations.push({ type: 'delete', id });
  scheduleDiskSave();
}
async function flushDiskSaves() {
  if (diskSaveRunning) return;
  diskSaveRunning = true;
  try {
    while (diskSaveOperations.length) {
      const operation = diskSaveOperations[0];
      const url = `/api/worlds/${encodeURIComponent(operation.id)}`;
      const response = await fetch(url, operation.type === 'save'
        ? { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(operation.world) }
        : { method: 'DELETE' });
      if (!response.ok) {
        const details = await response.text();
        throw new Error(details || `HTTP ${response.status}`);
      }
      const completedIndex = diskSaveOperations.indexOf(operation);
      if (completedIndex >= 0) diskSaveOperations.splice(completedIndex, 1);
    }
  } catch (error) {
    setWorldStorageMessage(`Could not save worlds to saved-worlds: ${error.message}`);
  } finally {
    diskSaveRunning = false;
  }
}
async function loadDiskWorlds() {
  try {
    const response = await fetch('/api/worlds', { cache: 'no-store' });
    if (!response.ok) throw new Error((await response.text()) || `HTTP ${response.status}`);
    const storedWorlds = await response.json();
    if (!Array.isArray(storedWorlds)) throw new TypeError('The saved-worlds folder returned invalid data.');

    const diskWorlds = storedWorlds.length ? parseWorlds(JSON.stringify(storedWorlds)) : [];
    const diskById = new Map(diskWorlds.map((world) => [world.id, world]));
    const mergedWorlds = new Map(diskById);
    const worldsToUpload = [];
    for (const localWorld of worlds) {
      const diskWorld = diskById.get(localWorld.id);
      if (!diskWorld || localWorld.updatedAt > diskWorld.updatedAt) {
        mergedWorlds.set(localWorld.id, localWorld);
        worldsToUpload.push(localWorld);
      }
    }

    const previousActiveId = activeWorld.id;
    const previousActiveUpdatedAt = activeWorld.updatedAt;
    worlds = [...mergedWorlds.values()];
    if (!worlds.length) worlds = [makeDefaultWorld()];
    activeWorldId = worlds.some((world) => world.id === activeWorldId) ? activeWorldId : worlds[0].id;
    const restoredActiveWorld = worlds.find((world) => world.id === activeWorldId);
    selectedWorldId = worlds.some((world) => world.id === selectedWorldId) ? selectedWorldId : activeWorldId;
    if (restoredActiveWorld.id !== previousActiveId || restoredActiveWorld.updatedAt !== previousActiveUpdatedAt) {
      if (worldGenerated || gameStarted) {
        activateWorld(restoredActiveWorld);
      } else {
        activeWorld = restoredActiveWorld;
        activeWorldId = restoredActiveWorld.id;
      }
    } else {
      activeWorld = restoredActiveWorld;
    }

    localStorage.setItem(WORLD_STORAGE_KEY, JSON.stringify(worlds));
    localStorage.setItem(ACTIVE_WORLD_KEY, activeWorld.id);
    for (const world of worldsToUpload) queueDiskSave(world);
    renderWorldList();
  } catch (error) {
    console.error('Could not load saved worlds from disk:', error);
    setWorldStorageMessage(`Could not load saved worlds from saved-worlds: ${error.message}`);
  }
}
function saveWorlds() {
  try {
    capturePlayerPosition(activeWorld);
    activeWorld.updatedAt = Date.now();
    localStorage.setItem(WORLD_STORAGE_KEY, JSON.stringify(worlds));
    localStorage.setItem(ACTIVE_WORLD_KEY, activeWorld.id);
    queueDiskSave(activeWorld);
    return true;
  } catch (error) {
    console.error('Could not save worlds to this browser:', error);
    const status = document.querySelector('#world-message');
    if (status) status.textContent = 'Could not save world data. Browser storage may be full.';
    return false;
  }
}
function exportWorldBackup(world) {
  const backup = {
    format: 'wildblock-world',
    version: 1,
    exportedAt: new Date().toISOString(),
    world
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${world.name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').trim() || 'wildblock-world'}.wildblock.json`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function importWorldBackup(file) {
  if (file.size > 12 * 1024 * 1024) throw new Error('Backup is too large (maximum 12 MB).');
  const backup = JSON.parse(await file.text());
  if (backup?.format !== 'wildblock-world' || backup.version !== 1 || !backup.world ||
    typeof backup.world.id !== 'string' || typeof backup.world.name !== 'string' ||
    !Number.isSafeInteger(backup.world.seed) || !WORLD_RADII.includes(backup.world.radius) ||
    !['creative', 'survival'].includes(backup.world.mode) ||
    !['peaceful', 'normal', 'hard'].includes(backup.world.difficulty) ||
    !backup.world.edits || typeof backup.world.edits !== 'object' || Array.isArray(backup.world.edits)) {
    throw new TypeError('This is not a supported Wildblock world backup.');
  }
  if (Object.keys(backup.world.edits).length > 30000) throw new Error('Backup contains too many block changes.');
  const importedWorld = parseWorlds(JSON.stringify([backup.world]))[0];
  if (importedWorld.id !== backup.world.id) throw new TypeError('The backup world data is invalid.');
  const baseName = `${importedWorld.name} (imported)`;
  let name = baseName;
  let suffix = 2;
  while (worlds.some((world) => world.name === name)) {
    name = `${baseName} ${suffix}`;
    suffix += 1;
  }
  importedWorld.id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  importedWorld.name = name;
  worlds.push(importedWorld);
  const previousSelection = selectedWorldId;
  selectedWorldId = importedWorld.id;
  if (!saveWorlds()) {
    worlds.pop();
    selectedWorldId = previousSelection;
    return false;
  }
  queueDiskSave(importedWorld);
  renderWorldList();
  document.querySelector('#world-message').textContent = `Imported "${importedWorld.name}".`;
  return true;
}
function queueWorldSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveWorlds, 300);
}
const blocks = new Map();
const surfaceCache = new Map();
const CHUNK_SIZE = 24;
const chunkBlockKeys = new Map();
const fluidBlockKeys = new Set();
const fluidFlowQueue = [];
const queuedFluidKeys = new Set();
const deferredLavaKeys = new Set();
function queueFluidFlow(key) {
  if (queuedFluidKeys.has(key)) return;
  queuedFluidKeys.add(key);
  fluidFlowQueue.push(key);
}
const torchBlockKeys = new Set();
const keyOf = (x, y, z) => `${x},${y},${z}`;
const getBlock = (x, y, z) => blocks.get(keyOf(x, y, z));
const isFluidBlock = (kind) => kind === 'water' || kind === 'lava';
const chunkKeyOf = (x, z) => `${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`;
function updateBlockData(x, y, z, kind) {
  const key = keyOf(x, y, z);
  const chunkKey = chunkKeyOf(x, z);
  const previousKind = blocks.get(key);
  if (kind) {
    blocks.set(key, kind);
    if (!chunkBlockKeys.has(chunkKey)) chunkBlockKeys.set(chunkKey, new Set());
    chunkBlockKeys.get(chunkKey).add(key);
    if (isFluidBlock(kind)) {
      fluidBlockKeys.add(key);
      if (!isFluidBlock(previousKind)) queueFluidFlow(key);
      if (!Number.isSafeInteger(activeWorld.fluidLevels[key])) activeWorld.fluidLevels[key] = 0;
    } else {
      fluidBlockKeys.delete(key);
      delete activeWorld.fluidLevels[key];
    }
    if (kind === 'torch') torchBlockKeys.add(key);
    else torchBlockKeys.delete(key);
  } else {
    blocks.delete(key);
    chunkBlockKeys.get(chunkKey)?.delete(key);
    fluidBlockKeys.delete(key);
    torchBlockKeys.delete(key);
    delete activeWorld.fluidLevels[key];
  }
  if (!isFluidBlock(previousKind) || !isFluidBlock(kind)) surfaceCache.delete(keyOf(x, 0, z));
  activeWorld.edits[key] = kind ?? null;
}
function settleFallingColumn(x, y, z) {
  const moved = [];
  let scanY = y + 1;
  while (scanY <= 64) {
    const kind = getBlock(x, scanY, z);
    if (!kind) {
      scanY += 1;
      continue;
    }
    if (kind !== 'sand' && kind !== 'gravel') break;
    let destinationY = scanY;
    while (destinationY > 0 && !getBlock(x, destinationY - 1, z)) destinationY -= 1;
    if (destinationY === scanY) break;
    updateBlockData(x, destinationY, z, kind);
    updateBlockData(x, scanY, z, null);
    moved.push({ x, y: destinationY, z, kind }, { x, y: scanY, z, kind: null });
    scanY = destinationY + 1;
  }
  return moved;
}
function setBlocks(changes, sync = true) {
  const applied = [];
  for (const change of changes) {
    updateBlockData(change.x, change.y, change.z, change.kind);
    applied.push(change);
  }
  const columns = new Map();
  for (const change of changes) {
    if (change.kind) continue;
    const column = `${change.x},${change.z}`;
    columns.set(column, Math.min(columns.get(column) ?? change.y, change.y));
  }
  for (const [column, y] of columns) {
    const [x, z] = column.split(',').map(Number);
    applied.push(...settleFallingColumn(x, y, z));
  }
  if (!applied.length) return;
  queueWorldSave();
  const chunks = new Set();
  for (const change of applied) {
    for (const chunkKey of affectedChunkKeys(change.x, change.z)) chunks.add(chunkKey);
    if (sync) queueLanBlockChange({
      x: change.x,
      y: change.y,
      z: change.z,
      kind: change.kind ?? null,
      fluidLevel: isFluidBlock(change.kind) ? activeWorld.fluidLevels[keyOf(change.x, change.y, change.z)] ?? 0 : undefined
    });
  }
  for (const chunkKey of chunks) rebuildChunkMeshes(chunkKey);
}
const setBlock = (x, y, z, kind, sync = true) => setBlocks([{ x, y, z, kind }], sync);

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
  if (temperature > 0.6 && moisture > 0.72) return { id: 'jungle', label: 'Jungle' };
  if (temperature > 0.35 && temperature < 0.66 && moisture > 0.56 && moisture <= 0.66) return { id: 'swamp', label: 'Swamp' };
  if (moisture > 0.66) return { id: 'forest', label: 'Forest' };
  if (worldNoise(x, z, seed + 511, 20) > 0.67) return { id: 'highlands', label: 'Highlands' };
  return { id: 'meadow', label: 'Meadow' };
}
function itemMetadata(kind) {
  if (itemDetails[kind]) return itemDetails[kind];
  if (['coal', 'copper', 'iron', 'gold', 'diamond'].includes(kind)) {
    return { group: 'ore', category: 'RAW RESOURCE', type: 'Mineable ore', description: 'A mineral vein buried in the terrain. Use the right pickaxe to harvest it.' };
  }
  if (['furnace', 'craftingTable', 'bed'].includes(kind)) {
    return { group: 'station', category: 'PLACEABLE STATION', type: 'World utility', description: 'Place this block in the world and interact with it to use its special function.' };
  }
  if (kind === 'water' || kind === 'lava') {
    return { group: 'fluid', category: 'WORLD FLUID', type: 'Cannot be collected', description: 'A flowing world block. Solid blocks can redirect or contain it.' };
  }
  return { group: 'block', category: 'BUILDING BLOCK', type: 'Placeable material', description: 'A building material that can be placed, removed, and used in recipes.' };
}
function terrainHeight(x, z, seed = activeWorld.seed, biome = biomeAt(x, z, seed)) {
  const phaseX = ((seed >>> 0) % 65536) / 65536 * Math.PI * 2;
  const phaseZ = ((seed >>> 16) % 65536) / 65536 * Math.PI * 2;
  const rolling = 5 + Math.sin(x * 0.085 + phaseX) * 1.6 + Math.cos(z * 0.09 + phaseZ) * 1.5 +
    Math.sin((x + z) * 0.055 + phaseX) * 1.2;
  const roughness = worldNoise(x, z, seed + 743, 17);
  const relief = biome.id === 'highlands' ? roughness * 20 : biome.id === 'tundra' ? roughness * 6 : biome.id === 'desert' ? roughness * 2 : roughness * 4;
  return THREE.MathUtils.clamp(Math.floor(rolling + relief), 3, 26);
}
function getLandmarks(seed, radius = WORLD_RADIUS) {
  const anchors = [
    { x: -37, z: -11, title: 'Forgotten Shrine' },
    { x: 36, z: 12, title: 'Old Watchtower' },
    { x: -9, z: 38, title: 'Wayfarer Camp' },
    { x: 12, z: -38, title: 'Broken Monument' },
    { x: -59, z: -51, title: 'Sunken Archive' },
    { x: 61, z: 53, title: 'Skyward Observatory' },
    { x: -68, z: 24, title: 'Overgrown Aqueduct' },
    { x: 74, z: -45, title: 'Basalt Gate' },
    { x: -17, z: -73, title: 'Frostbound Vault' }
  ];
  const landmarkScale = (radius - 10) / 80;
  return anchors.map((anchor, index) => {
    const x = Math.round(anchor.x * landmarkScale) + Math.round((seeded(index + 19, index * 7 + 3, seed) - 0.5) * 10 * landmarkScale);
    const z = Math.round(anchor.z * landmarkScale) + Math.round((seeded(index * 5 + 11, index + 29, seed) - 0.5) * 10 * landmarkScale);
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
  surfaceCache.clear();
  const radius = world.radius ?? WORLD_RADIUS;
  for (let x = -radius; x < radius; x += 1) {
    for (let z = -radius; z < radius; z += 1) {
      const biome = biomeAt(x, z, world.seed);
      const height = terrainHeight(x, z, world.seed, biome);
      for (let y = 0; y <= height; y += 1) {
        const cave = y > 1 && y < height - 3 &&
          worldNoise(x + y * 0.22, z - y * 0.19, world.seed + 911, 8) > 0.79;
        if (cave) {
          if (y <= 3 && seeded(x + y * 11, z - y * 7, world.seed + 2521) > 0.72) {
            blocks.set(keyOf(x, y, z), 'lava');
          }
          continue;
        }
        let kind = y === 0 ? 'bedrock' : y === height
          ? biome.id === 'desert' ? 'sand' : biome.id === 'swamp' && seeded(x, z, world.seed + 509) > 0.78 ? 'clay' : biome.id === 'tundra' || biome.id === 'highlands' && height > 17 ? 'snow' : biome.id === 'highlands' && height > 12 ? 'stone' : 'grass'
          : y >= height - (biome.id === 'desert' ? 4 : 2) ? biome.id === 'desert' ? 'sand' : biome.id === 'swamp' ? 'clay' : 'dirt' : 'stone';
        if (kind === 'stone' && y > 1) {
          const ore = worldNoise(x + y * 0.31, z - y * 0.27, world.seed + 1201 + y * 37, 4);
          if (y <= 4 && ore > 0.997) kind = 'diamond';
          else if (y <= 8 && ore > 0.993) kind = 'gold';
          else if (ore > 0.985) kind = 'iron';
          else if (ore > 0.96) kind = 'coal';
          else if (ore > 0.94) kind = 'copper';
        }
        blocks.set(keyOf(x, y, z), kind);
      }
      if (height < 7 && !['desert', 'tundra'].includes(biome.id)) {
        for (let y = height + 1; y <= 7; y += 1) blocks.set(keyOf(x, y, z), 'water');
      }
      const treeOdds = biome.id === 'jungle' ? 0.9 : biome.id === 'forest' ? 0.95 : biome.id === 'swamp' ? 0.975 : biome.id === 'tundra' || biome.id === 'highlands' ? 0.985 : biome.id === 'meadow' ? 0.992 : 1;
      if (height >= 7 && seeded(x, z, world.seed + 1709) > treeOdds && Math.hypot(x, z) > 9) {
        const pine = biome.id === 'tundra' || biome.id === 'highlands';
        const trunk = pine ? 'pineWood' : 'wood';
        const foliage = pine ? 'pineLeaves' : 'leaves';
        const trunkHeight = biome.id === 'jungle'
          ? 6 + Math.floor(seeded(x + 17, z - 3, world.seed) * 4)
          : 4 + Math.floor(seeded(x + 17, z - 3, world.seed) * 3);
        for (let y = height + 1; y <= height + trunkHeight; y += 1) blocks.set(keyOf(x, y, z), trunk);
        const canopyStart = height + trunkHeight - (pine ? 4 : 2);
        for (let ly = canopyStart; ly <= height + trunkHeight + (pine ? 2 : 1); ly += 1) {
          const layer = ly - canopyStart;
          const radius = pine ? Math.max(0, 2 - Math.floor(layer / 2))
            : biome.id === 'jungle' ? Math.max(1, 3 - Math.floor(layer / 2))
              : layer === trunkHeight - 1 ? 1 : 2;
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
  activeLandmarks = getLandmarks(world.seed, radius);
  for (const landmark of activeLandmarks) buildLandmark(landmark, world.seed);
  for (const [key, kind] of Object.entries(world.edits)) {
    if (kind === null) blocks.delete(key);
    else if (worldBlockKinds.has(kind)) blocks.set(key, kind);
  }
}

const faces = [
  { direction: [1, 0, 0], corners: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], axis: 0, tangentA: 1, tangentB: 2 },
  { direction: [-1, 0, 0], corners: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]], axis: 0, tangentA: 1, tangentB: 2 },
  { direction: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], axis: 1, tangentA: 0, tangentB: 2 },
  { direction: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], axis: 1, tangentA: 0, tangentB: 2 },
  { direction: [0, 0, 1], corners: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]], axis: 2, tangentA: 0, tangentB: 1 },
  { direction: [0, 0, -1], corners: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], axis: 2, tangentA: 0, tangentB: 1 }
];
const faceVertexOrder = [0, 1, 2, 0, 2, 3];
const faceUv = [[0, 0], [0, 1], [1, 1], [1, 0]];
const shapeBoxes = {
  door: [[0.06, 0, 0.44, 0.94, 1, 0.56]],
  doorTop: [[0.06, 0, 0.44, 0.94, 1, 0.56]],
  doorOpen: [[0.44, 0, 0.06, 0.56, 1, 0.94]],
  doorTopOpen: [[0.44, 0, 0.06, 0.56, 1, 0.94]],
  trapdoor: [[0, 0, 0, 1, 0.13, 1]],
  trapdoorOpen: [[0.44, 0, 0.06, 0.56, 0.94, 0.94]],
  glassPane: [[0.44, 0, 0.04, 0.56, 1, 0.96], [0.04, 0, 0.44, 0.96, 1, 0.56]],
  fence: [[0.39, 0, 0.39, 0.61, 1.5, 0.61], [0.08, 0.34, 0.42, 0.92, 0.5, 0.58], [0.08, 0.9, 0.42, 0.92, 1.06, 0.58], [0.42, 0.34, 0.08, 0.58, 0.5, 0.92], [0.42, 0.9, 0.08, 0.58, 1.06, 0.92]],
  fenceGate: [[0.08, 0, 0.39, 0.22, 1.5, 0.61], [0.78, 0, 0.39, 0.92, 1.5, 0.61], [0.2, 0.34, 0.42, 0.8, 0.5, 0.58], [0.2, 0.9, 0.42, 0.8, 1.06, 0.58]],
  fenceGateOpen: [[0.08, 0, 0.39, 0.22, 1.5, 0.61], [0.78, 0, 0.39, 0.92, 1.5, 0.61], [0.42, 0.34, 0.2, 0.58, 0.5, 0.8], [0.42, 0.9, 0.2, 0.58, 1.06, 0.8]],
  stairs: [[0, 0, 0, 1, 0.5, 1], [0, 0.5, 0.5, 1, 1, 1]],
  slab: [[0, 0, 0, 1, 0.5, 1]],
  torch: [[0.43, 0, 0.43, 0.57, 0.72, 0.57]]
};
const shapedBlockKinds = new Set(Object.keys(shapeBoxes));
const fullBlockBox = [[0, 0, 0, 1, 1, 1]];
const noCollisionBoxes = [];
function collisionBoxes(kind) {
  if (!kind || isFluidBlock(kind) || kind === 'torch' || kind === 'doorOpen' || kind === 'doorTopOpen' || kind === 'fenceGateOpen') return noCollisionBoxes;
  return shapeBoxes[kind] ?? fullBlockBox;
}
function solidBlock(x, y, z) {
  const kind = getBlock(x, y, z);
  return kind && kind !== 'leaves' && kind !== 'pineLeaves' ? 1 : 0;
}
function faceShade(x, y, z, direction, tangentA, tangentB, corner) {
  const offsetA = corner[tangentA] ? 1 : -1;
  const offsetB = corner[tangentB] ? 1 : -1;
  const baseX = x + direction[0];
  const baseY = y + direction[1];
  const baseZ = z + direction[2];
  const sideA = solidBlock(baseX + (tangentA === 0 ? offsetA : 0), baseY + (tangentA === 1 ? offsetA : 0), baseZ + (tangentA === 2 ? offsetA : 0));
  const sideB = solidBlock(baseX + (tangentB === 0 ? offsetB : 0), baseY + (tangentB === 1 ? offsetB : 0), baseZ + (tangentB === 2 ? offsetB : 0));
  const diagonal = sideA && sideB ? 0 : solidBlock(
    baseX + (tangentA === 0 ? offsetA : 0) + (tangentB === 0 ? offsetB : 0),
    baseY + (tangentA === 1 ? offsetA : 0) + (tangentB === 1 ? offsetB : 0),
    baseZ + (tangentA === 2 ? offsetA : 0) + (tangentB === 2 ? offsetB : 0)
  );
  return 1 - (sideA && sideB ? 3 : sideA + sideB + diagonal) * 0.2;
}
let worldMeshes = [];
const chunkMeshes = new Map();
const worldMeshIndices = new Map();
function addWorldMesh(mesh) {
  worldMeshIndices.set(mesh, worldMeshes.length);
  worldMeshes.push(mesh);
}
function removeWorldMesh(mesh) {
  const index = worldMeshIndices.get(mesh);
  if (index === undefined) return;
  const lastMesh = worldMeshes.pop();
  worldMeshIndices.delete(mesh);
  if (index < worldMeshes.length) {
    worldMeshes[index] = lastMesh;
    worldMeshIndices.set(lastMesh, index);
  }
}
function parseBlockKey(key) {
  const firstComma = key.indexOf(',');
  const secondComma = key.indexOf(',', firstComma + 1);
  return [
    Number(key.slice(0, firstComma)),
    Number(key.slice(firstComma + 1, secondComma)),
    Number(key.slice(secondComma + 1))
  ];
}
const torchLights = Array.from({ length: 8 }, () => {
  const light = new THREE.PointLight(0xffa64a, 0, 13, 2);
  light.visible = false;
  scene.add(light);
  return light;
});
let torchLightTimer = 0;
function updateTorchLighting(delta) {
  torchLightTimer += delta;
  if (torchLightTimer < 0.25) return;
  torchLightTimer = 0;
  const nearby = [];
  for (const key of torchBlockKeys) {
    const [x, y, z] = parseBlockKey(key);
    const distanceSquared = (player.x - x - 0.5) ** 2 + (player.y - y - 0.5) ** 2 + (player.z - z - 0.5) ** 2;
    if (distanceSquared >= 15 * 15) continue;
    const torch = { x, y, z, distanceSquared };
    const index = nearby.findIndex((entry) => distanceSquared < entry.distanceSquared);
    if (index < 0) {
      if (nearby.length < torchLights.length) nearby.push(torch);
    } else {
      nearby.splice(index, 0, torch);
      if (nearby.length > torchLights.length) nearby.pop();
    }
  }
  for (let index = 0; index < torchLights.length; index += 1) {
    const light = torchLights[index];
    const torch = nearby[index];
    light.visible = Boolean(torch);
    if (torch) {
      light.position.set(torch.x + 0.5, torch.y + 0.68, torch.z + 0.5);
      light.intensity = THREE.MathUtils.clamp(1.7 - torch.distanceSquared * 0.004, 0.8, 1.7);
    }
  }
}
function removeChunkMeshes(chunkKey) {
  const oldMeshes = chunkMeshes.get(chunkKey) ?? [];
  for (const mesh of oldMeshes) {
    scene.remove(mesh);
    mesh.geometry.dispose();
    removeWorldMesh(mesh);
  }
  chunkMeshes.delete(chunkKey);
}
function appendShapeBox(buffers, x, y, z, kind, box) {
  for (let faceIndex = 0; faceIndex < faces.length; faceIndex += 1) {
    const { direction, corners } = faces[faceIndex];
    const buffer = buffers[blockCategory[kind](faceIndex)];
    const shade = direction[1] > 0 ? 1 : direction[1] < 0 ? 0.62 : direction[0] ? 0.8 : 0.88;
    for (const cornerIndex of faceVertexOrder) {
      const corner = corners[cornerIndex];
      buffer.positions.push(
        x + box[corner[0] ? 3 : 0],
        y + box[corner[1] ? 4 : 1],
        z + box[corner[2] ? 5 : 2]
      );
      buffer.uvs.push(faceUv[cornerIndex][0], faceUv[cornerIndex][1]);
      buffer.normals.push(direction[0], direction[1], direction[2]);
      buffer.colors.push(shade, shade, shade);
    }
  }
}
function appendFluidFace(buffers, x, y, z, kind, faceIndex, points) {
  const { direction } = faces[faceIndex];
  const buffer = buffers[blockCategory[kind](faceIndex)];
  const shade = direction[1] > 0 ? 1 : direction[1] < 0 ? 0.62 : direction[0] ? 0.8 : 0.88;
  for (const cornerIndex of faceVertexOrder) {
    const point = points[cornerIndex];
    buffer.positions.push(point[0], point[1], point[2]);
    buffer.uvs.push(faceUv[cornerIndex][0], faceUv[cornerIndex][1]);
    buffer.normals.push(direction[0], direction[1], direction[2]);
    buffer.colors.push(shade, shade, shade);
  }
}
function fluidSurfaceHeight(key) {
  const level = Math.min(7, activeWorld.fluidLevels[key] ?? 0);
  return 1 - level * 0.125;
}
function appendFluidBlock(buffers, x, y, z, kind, key) {
  const height = fluidSurfaceHeight(key);
  if (!blocks.has(keyOf(x, y + 1, z))) {
    const { corners } = faces[2];
    appendFluidFace(buffers, x, y, z, kind, 2, corners.map((corner) => [x + corner[0], y + height, z + corner[2]]));
  }
  for (const faceIndex of [0, 1, 4, 5]) {
    const { direction, corners } = faces[faceIndex];
    const neighborKey = keyOf(x + direction[0], y, z + direction[2]);
    const neighborKind = blocks.get(neighborKey);
    if (neighborKind && !isFluidBlock(neighborKind)) continue;
    let lowerY = y;
    if (isFluidBlock(neighborKind)) {
      const neighborSurface = y + fluidSurfaceHeight(neighborKey);
      if (neighborSurface >= y + height) continue;
      lowerY = neighborSurface;
    }
    const points = corners.map((corner) => [
      x + corner[0],
      corner[1] ? y + height : lowerY,
      z + corner[2]
    ]);
    appendFluidFace(buffers, x, y, z, kind, faceIndex, points);
  }
}
function rebuildChunkMeshes(chunkKey) {
  removeChunkMeshes(chunkKey);
  const blockKeys = chunkBlockKeys.get(chunkKey);
  if (!blockKeys?.size) return;
  const buffers = Object.fromEntries(categories.map((category) => [category, { positions: [], uvs: [], normals: [], colors: [] }]));
  for (const key of blockKeys) {
    const kind = blocks.get(key);
    if (!kind) continue;
    const [x, y, z] = parseBlockKey(key);
    if (isFluidBlock(kind)) {
      appendFluidBlock(buffers, x, y, z, kind, key);
      continue;
    }
    if (shapedBlockKinds.has(kind)) {
      for (const box of shapeBoxes[kind]) appendShapeBox(buffers, x, y, z, kind, box);
      continue;
    }
    for (let faceIndex = 0; faceIndex < faces.length; faceIndex += 1) {
      const { direction, corners, tangentA, tangentB } = faces[faceIndex];
      const neighbor = getBlock(x + direction[0], y + direction[1], z + direction[2]);
      if (neighbor && !shapedBlockKinds.has(neighbor) && !isFluidBlock(neighbor)) continue;
      const category = blockCategory[kind](faceIndex);
      const buffer = buffers[category];
      const shades = [
        faceShade(x, y, z, direction, tangentA, tangentB, corners[0]),
        faceShade(x, y, z, direction, tangentA, tangentB, corners[1]),
        faceShade(x, y, z, direction, tangentA, tangentB, corners[2]),
        faceShade(x, y, z, direction, tangentA, tangentB, corners[3])
      ];
      for (const cornerIndex of faceVertexOrder) {
        const corner = corners[cornerIndex];
        buffer.positions.push(x + corner[0], y + corner[1], z + corner[2]);
        buffer.uvs.push(faceUv[cornerIndex][0], faceUv[cornerIndex][1]);
        buffer.normals.push(direction[0], direction[1], direction[2]);
        const shade = shades[cornerIndex];
        buffer.colors.push(shade, shade, shade);
      }
    }
  }
  const meshes = categories.flatMap((category, materialIndex) => {
    const data = buffers[category];
    if (!data.positions.length) return [];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(data.uvs, 2));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(data.colors, 3));
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, materials[materialIndex]);
    mesh.userData.category = category;
    mesh.userData.chunkKey = chunkKey;
    scene.add(mesh);
    return [mesh];
  });
  if (meshes.length) {
    chunkMeshes.set(chunkKey, meshes);
    for (const mesh of meshes) addWorldMesh(mesh);
  }
}
function affectedChunkKeys(x, z) {
  const chunkKey = chunkKeyOf(x, z);
  const affectedChunks = new Set([chunkKey]);
  for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
    for (let offsetZ = -1; offsetZ <= 1; offsetZ += 1) {
      const neighborChunkKey = chunkKeyOf(x + offsetX, z + offsetZ);
      if (neighborChunkKey !== chunkKey) affectedChunks.add(neighborChunkKey);
    }
  }
  return affectedChunks;
}
let fluidFlowTimer = 0;
let lavaFlowTimer = 0;
let fluidFlowIterator = null;
function considerFluidFlow(key, allowLavaFlow, changes, claimed) {
  const kind = blocks.get(key);
  if (!isFluidBlock(kind) || kind === 'lava' && !allowLavaFlow) return;
  const [x, y, z] = parseBlockKey(key);
  const level = activeWorld.fluidLevels[key] ?? 0;
  const belowKey = keyOf(x, y - 1, z);
  if (y > 1 && !blocks.has(belowKey) && !claimed.has(belowKey)) {
    changes.push({ x, y: y - 1, z, kind, level });
    claimed.add(belowKey);
    return;
  }
  const maxSpread = kind === 'water' ? 7 : 2;
  if (level >= maxSpread) return;
  const radius = activeWorld.radius ?? WORLD_RADIUS;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nextX = x + dx;
    const nextZ = z + dz;
    const nextKey = keyOf(nextX, y, nextZ);
    if (Math.abs(nextX) >= radius || Math.abs(nextZ) >= radius || blocks.has(nextKey) || claimed.has(nextKey)) continue;
    changes.push({ x: nextX, y, z: nextZ, kind, level: level + 1 });
    claimed.add(nextKey);
    if (changes.length >= 8) break;
  }
}
function updateFluidFlow(delta) {
  fluidFlowTimer += delta;
  lavaFlowTimer += delta;
  if (fluidFlowTimer < 0.28 || !fluidBlockKeys.size) return;
  fluidFlowTimer = 0;
  const allowLavaFlow = lavaFlowTimer >= 1.4;
  if (allowLavaFlow) {
    lavaFlowTimer = 0;
    for (const key of deferredLavaKeys) queueFluidFlow(key);
    deferredLavaKeys.clear();
  }
  const changes = [];
  const claimed = new Set();
  const hadQueuedWork = fluidFlowQueue.length > 0;
  let checked = 0;
  while (fluidFlowQueue.length && checked < 128 && changes.length < 8) {
    const key = fluidFlowQueue.pop();
    queuedFluidKeys.delete(key);
    if (blocks.get(key) === 'lava' && !allowLavaFlow) {
      deferredLavaKeys.add(key);
      checked += 1;
      continue;
    }
    considerFluidFlow(key, allowLavaFlow, changes, claimed);
    checked += 1;
  }
  if (!hadQueuedWork && !fluidFlowQueue.length) {
    fluidFlowIterator ??= fluidBlockKeys.values();
    for (; checked < 128 && changes.length < 8; checked += 1) {
      const next = fluidFlowIterator.next();
      if (next.done) {
        fluidFlowIterator = null;
        break;
      }
      considerFluidFlow(next.value, allowLavaFlow, changes, claimed);
    }
  }
  if (!changes.length) return;
  const affectedChunks = new Set();
  for (const change of changes) {
    updateBlockData(change.x, change.y, change.z, change.kind);
    activeWorld.fluidLevels[keyOf(change.x, change.y, change.z)] = change.level;
    queueLanBlockChange({ x: change.x, y: change.y, z: change.z, kind: change.kind, fluidLevel: change.level });
    for (const chunkKey of affectedChunkKeys(change.x, change.z)) affectedChunks.add(chunkKey);
  }
  queueWorldSave();
  for (const chunkKey of affectedChunks) rebuildChunkMeshes(chunkKey);
}
function rebuildWorld() {
  for (const mesh of worldMeshes) {
    scene.remove(mesh);
    mesh.geometry.dispose();
  }
  worldMeshes.length = 0;
  worldMeshIndices.clear();
  chunkMeshes.clear();
  chunkBlockKeys.clear();
  fluidBlockKeys.clear();
  torchBlockKeys.clear();
  fluidFlowQueue.length = 0;
  queuedFluidKeys.clear();
  deferredLavaKeys.clear();
  fluidFlowIterator = null;
  for (const key of blocks.keys()) {
    const [x, , z] = parseBlockKey(key);
    const chunkKey = chunkKeyOf(x, z);
    if (!chunkBlockKeys.has(chunkKey)) chunkBlockKeys.set(chunkKey, new Set());
    chunkBlockKeys.get(chunkKey).add(key);
    if (isFluidBlock(blocks.get(key))) fluidBlockKeys.add(key);
    if (blocks.get(key) === 'torch') torchBlockKeys.add(key);
  }
  for (const key of Object.keys(activeWorld.fluidLevels)) {
    if (!fluidBlockKeys.has(key)) delete activeWorld.fluidLevels[key];
  }
  for (const key of fluidBlockKeys) {
    if (isFluidBlock(activeWorld.edits[key])) queueFluidFlow(key);
  }
  for (const chunkKey of chunkBlockKeys.keys()) rebuildChunkMeshes(chunkKey);
}
const player = {
  x: activeWorld.playerPosition?.x ?? activeWorld.spawn.x,
  y: activeWorld.playerPosition?.y ?? findSpawnHeight(activeWorld),
  z: activeWorld.playerPosition?.z ?? activeWorld.spawn.z,
  vy: 0,
  yaw: activeWorld.playerPosition?.yaw ?? Math.PI * 0.72,
  pitch: activeWorld.playerPosition?.pitch ?? -0.12,
  grounded: false
};
function capturePlayerPosition(world) {
  world.playerPosition = { x: player.x, y: player.y, z: player.z, yaw: player.yaw, pitch: player.pitch };
}
const PLAYER_RADIUS = 0.29;
const PLAYER_HEIGHT = 1.78;
const EYE_HEIGHT = 1.58;
const PHYSICS_STEP = 1 / 120;
const mobObjects = new THREE.Group();
scene.add(mobObjects);
const remotePlayerObjects = new THREE.Group();
scene.add(remotePlayerObjects);
const remotePlayerCube = new THREE.BoxGeometry(1, 1, 1);
const remotePlayers = new Map();
const mobCube = new THREE.BoxGeometry(1, 1, 1);
const hostileMobKinds = new Set(['zombie', 'skeleton']);
const mobMaterials = Object.fromEntries(Object.entries({
  zombieHead: 0x6d9a58, zombieBody: 0x3f7868, zombieLegs: 0x364c79,
  skeleton: 0xd8d2ba, skeletonShadow: 0x77786e, skeletonEye: 0x272d2a,
  sheep: 0xe9e6d9, sheepFace: 0xaaa18d, pig: 0xd98986, pigFace: 0xe6aaa1,
  chicken: 0xf0ead8, chickenWing: 0xd7d0bc, chickenBeak: 0xe6a43a, chickenComb: 0xb94a3f,
  cow: 0x624735, cowFace: 0x987d68, cowPatch: 0xd3c5a6,
  legs: 0x544d42, chickenLegs: 0xb96c35
}).map(([name, color]) => [name, new THREE.MeshLambertMaterial({ color })]));
const mobs = [];
let targetMob = null;
let nextMobId = 0;
let worldTime = activeWorld.timeOfDay ?? 0.28;
let mobSpawnTimer = 0;
let timeSaveTimer = 0;
let playerAttackTimer = 0;
let sprintDrainTimer = 0;
let hungerDrainTimer = 0;
let regenerationTimer = 0;
let starvationTimer = 0;
let fluidDamageTimer = 0;
let isNight = worldTime > 0.72 || worldTime < 0.22;
let displayedMinute = -1;
const cameraDirection = new THREE.Vector3();
const raycaster = new THREE.Raycaster();
const targetWorldMeshes = [];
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
let creativeFlying = false;
let lastSpaceTapAt = 0;
let selectedHotbarSlot = 0;
let inspectedInventoryIndex = 0;
let inventoryCursor = null;
let inventoryCursorOrigin = null;
let activeStationKind = null;
let openingInventory = false;
let targetHit = null;
let lastFrame = performance.now();
let physicsAccumulator = 0;
let targetRefreshTimer = 0;
let toastTimer;
const titleScreen = document.querySelector('#title-screen');
const menuViews = [...document.querySelectorAll('.menu-view')];
const crosshair = document.querySelector('#crosshair');
const targetName = document.querySelector('#target-name');
const toast = document.querySelector('#toast');
const daytimeLabel = document.querySelector('#daytime-label');
let gameStarted = false;
let playerDead = false;
let optionsReturnView = 'main';
let lanRoom = null;
let lanSyncTimer = null;
let lanSyncInFlight = false;
let lanSequence = 0;
let lanFailures = 0;
const outgoingLanBlocks = [];
const storedNumber = (key, fallback, min, max) => {
  const raw = localStorage.getItem(key);
  const value = raw === null ? fallback : Number(raw);
  return Number.isFinite(value) ? THREE.MathUtils.clamp(value, min, max) : fallback;
};
let mouseSensitivity = storedNumber('wildblock.mouseSensitivity', 1, 0.4, 2);
let fieldOfView = storedNumber('wildblock.fov', 74, 60, 110);
let renderDistance = storedNumber('wildblock.renderDistance', 96, 32, 220);
let dayLength = storedNumber('wildblock.dayLength', 240, 120, 600);
let invertMouseY = localStorage.getItem('wildblock.invertMouseY') === 'true';
let ambientSoundEnabled = localStorage.getItem('wildblock.ambientSound') === 'true';
let audioContext = null;
let ambienceGain = null;
let ambienceFilter = null;
let ambienceTimer = 0;
const sensitivitySlider = document.querySelector('#sensitivity');
sensitivitySlider.value = String(Math.round(mouseSensitivity * 100));
document.querySelector('#sensitivity-value').value = `${sensitivitySlider.value}%`;
const fovSlider = document.querySelector('#fov-setting');
fovSlider.value = String(fieldOfView);
document.querySelector('#fov-value').value = `${fieldOfView}°`;
const distanceSlider = document.querySelector('#render-distance');
distanceSlider.value = String(renderDistance);
document.querySelector('#render-distance-value').value = `${renderDistance} blocks`;
const dayLengthSlider = document.querySelector('#day-length-setting');
dayLengthSlider.value = String(dayLength);
document.querySelector('#day-length-value').value = `${Math.round(dayLength / 60)} min`;
const invertMouseToggle = document.querySelector('#invert-mouse');
invertMouseToggle.checked = invertMouseY;
const ambientSoundToggle = document.querySelector('#ambient-sound');
ambientSoundToggle.checked = ambientSoundEnabled;
camera.fov = fieldOfView;
camera.updateProjectionMatrix();
scene.fog.near = Math.min(36, renderDistance * 0.35);
scene.fog.far = renderDistance;
camera.far = Math.max(220, renderDistance + 48);
camera.updateProjectionMatrix();
const worldClockValue = document.querySelector('#world-clock-value');

function notify(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 1400);
}
async function setAudioEnabled(enabled) {
  ambientSoundEnabled = enabled;
  localStorage.setItem('wildblock.ambientSound', String(enabled));
  if (!enabled) {
    if (audioContext?.state === 'running') await audioContext.suspend();
    return;
  }
  if (!window.AudioContext) throw new Error('Web Audio is not supported by this browser.');
  if (!audioContext) {
    audioContext = new AudioContext();
    const sampleRate = audioContext.sampleRate;
    const buffer = audioContext.createBuffer(1, sampleRate * 2, sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) samples[index] = (Math.random() * 2 - 1) * 0.12;
    const source = audioContext.createBufferSource();
    ambienceFilter = audioContext.createBiquadFilter();
    ambienceFilter.type = 'lowpass';
    ambienceFilter.frequency.value = 680;
    ambienceGain = audioContext.createGain();
    ambienceGain.gain.value = 0;
    source.buffer = buffer;
    source.loop = true;
    source.connect(ambienceFilter).connect(ambienceGain).connect(audioContext.destination);
    source.start();
  }
  await audioContext.resume();
}
function playGameSound(kind) {
  if (!ambientSoundEnabled || audioContext?.state !== 'running') return;
  const sounds = {
    break: [190, 90, 0.065],
    place: [430, 290, 0.055],
    hit: [120, 55, 0.09],
    level: [500, 820, 0.16]
  };
  const sound = sounds[kind];
  if (!sound) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const now = audioContext.currentTime;
  oscillator.type = kind === 'place' || kind === 'level' ? 'triangle' : 'square';
  oscillator.frequency.setValueAtTime(sound[0], now);
  oscillator.frequency.exponentialRampToValueAtTime(sound[1], now + sound[2]);
  gain.gain.setValueAtTime(0.035, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + sound[2]);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + sound[2]);
}
function updateAmbientSound(delta) {
  if (!ambientSoundEnabled || !audioContext || audioContext.state !== 'running') return;
  ambienceTimer += delta;
  if (ambienceTimer < 1) return;
  ambienceTimer = 0;
  const terrain = terrainHeight(player.x, player.z);
  const cave = locked && player.y < terrain - 2;
  const volume = locked ? cave ? 0.055 : 0.018 : 0;
  ambienceGain.gain.setTargetAtTime(volume, audioContext.currentTime, 1.5);
  ambienceFilter.frequency.setTargetAtTime(cave ? 260 : 680, audioContext.currentTime, 1.5);
}
async function lanRequest(baseUrl, route, payload = null) {
  const response = await fetch(`${baseUrl}${route}`, {
    method: payload === null ? 'GET' : 'POST',
    headers: payload === null ? undefined : { 'Content-Type': 'application/json' },
    body: payload === null ? undefined : JSON.stringify(payload),
    cache: 'no-store'
  });
  if (response.status === 204) return null;
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error ?? `LAN server returned ${response.status}.`);
  return result;
}
function readStoredLanSession() {
  const raw = localStorage.getItem(LAN_SESSION_STORAGE_KEY);
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw);
    const baseUrl = new URL(saved.baseUrl);
    if (!/^[A-Z0-9]{6}$/.test(saved.code) || typeof saved.playerId !== 'string' ||
      !/^[a-f0-9]{48}$/.test(saved.resumeToken) ||
      saved.isHost && !/^[a-f0-9]{48}$/.test(saved.hostToken) ||
      !['http:', 'https:'].includes(baseUrl.protocol)) throw new TypeError('Saved LAN session is invalid.');
    return {
      baseUrl: baseUrl.origin,
      code: saved.code,
      playerId: saved.playerId,
      resumeToken: saved.resumeToken,
      isHost: Boolean(saved.isHost),
      hostToken: saved.isHost ? saved.hostToken : null,
      name: typeof saved.name === 'string' ? saved.name.slice(0, 16) : 'Explorer'
    };
  } catch (error) {
    console.warn('Could not restore saved LAN session:', error);
    localStorage.removeItem(LAN_SESSION_STORAGE_KEY);
    return null;
  }
}
function persistLanSession(session) {
  localStorage.setItem(LAN_SESSION_STORAGE_KEY, JSON.stringify({
    baseUrl: session.baseUrl,
    code: session.code,
    playerId: session.playerId,
    resumeToken: session.resumeToken,
    isHost: session.isHost,
    hostToken: session.hostToken ?? null,
    name: session.name
  }));
  updateLanReconnectButton();
}
function clearStoredLanSession(session) {
  const saved = readStoredLanSession();
  if (saved?.code === session.code && saved.resumeToken === session.resumeToken) {
    localStorage.removeItem(LAN_SESSION_STORAGE_KEY);
  }
  const reconnectButton = document.querySelector('#reconnect-lan-button');
  if (reconnectButton) reconnectButton.hidden = !readStoredLanSession();
}
function updateLanReconnectButton() {
  const button = document.querySelector('#reconnect-lan-button');
  if (button) button.hidden = Boolean(lanRoom) || !readStoredLanSession();
}
function lanBaseAddress() {
  const input = document.querySelector('#lan-server-address').value.trim();
  const address = input || window.location.origin;
  const url = new URL(/^https?:\/\//i.test(address) ? address : `http://${address}`);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('Use an HTTP LAN address such as http://192.168.1.20:3000.');
  return url.origin;
}
function localPlayerName() {
  const input = document.querySelector('#lan-player-name');
  const name = input.value.trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 16);
  return name || 'Explorer';
}
function updateLanMessage(message) {
  document.querySelector('#lan-message').textContent = message;
}
function lanWorldSnapshot() {
  return {
    name: activeWorld.name,
    seed: activeWorld.seed,
    mode: activeWorld.mode,
    difficulty: activeWorld.difficulty,
    radius: activeWorld.radius,
    timeOfDay: worldTime,
    spawn: { ...activeWorld.spawn },
    edits: { ...activeWorld.edits },
    fluidLevels: { ...activeWorld.fluidLevels }
  };
}
function applyLanWorldSnapshot(snapshot) {
  if (!snapshot || !lanRoom) return;
  const isHost = lanRoom.isHost;
  const id = isHost ? activeWorld.id : `lan-${lanRoom.code.toLowerCase()}`;
  let world = isHost ? activeWorld : worlds.find((item) => item.id === id);
  if (!world) {
    world = {
      id,
      name: `LAN · ${lanRoom.code}`,
      seed: snapshot.seed,
      mode: snapshot.mode,
      difficulty: snapshot.difficulty,
      radius: snapshot.radius,
      timeOfDay: snapshot.timeOfDay,
      health: 20,
      hunger: 20,
      experience: 0,
      toolDurability: {},
      edits: {},
      fluidLevels: {},
      inventorySlots: initialInventory(snapshot.mode),
      craftingGrid: emptyCraftingGrid(),
      discoveries: [],
      spawn: { ...snapshot.spawn },
      playerPosition: null
    };
    worlds.push(world);
  }
  Object.assign(world, {
    name: isHost ? snapshot.name : `LAN · ${lanRoom.code}`,
    seed: snapshot.seed,
    mode: snapshot.mode,
    difficulty: snapshot.difficulty,
    radius: snapshot.radius,
    timeOfDay: snapshot.timeOfDay,
    spawn: { ...snapshot.spawn },
    edits: { ...snapshot.edits },
    fluidLevels: { ...snapshot.fluidLevels }
  });
  saveWorlds();
  activateWorld(world);
}
function queueLanBlockChange(change) {
  if (!lanRoom) return;
  const existing = outgoingLanBlocks.findIndex((item) => item.x === change.x && item.y === change.y && item.z === change.z);
  if (existing >= 0) outgoingLanBlocks[existing] = change;
  else outgoingLanBlocks.push(change);
}
function makeRemoteAvatar(player) {
  let hash = 0;
  for (const character of player.id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  const colors = [0x69a8be, 0xc98b57, 0x987ac4, 0x63a17a, 0xc66a68, 0xb9a746];
  const tunic = new THREE.MeshLambertMaterial({ color: colors[hash % colors.length] });
  const skin = new THREE.MeshLambertMaterial({ color: 0xe6bf9a });
  const dark = new THREE.MeshLambertMaterial({ color: 0x35403d });
  const group = new THREE.Group();
  const addPart = (material, position, size) => {
    const part = new THREE.Mesh(remotePlayerCube, material);
    part.position.set(...position);
    part.scale.set(...size);
    group.add(part);
  };
  addPart(skin, [0, 1.53, 0], [0.45, 0.48, 0.42]);
  addPart(tunic, [0, 0.94, 0], [0.58, 0.68, 0.34]);
  addPart(tunic, [-0.38, 0.94, 0], [0.2, 0.68, 0.24]);
  addPart(tunic, [0.38, 0.94, 0], [0.2, 0.68, 0.24]);
  addPart(dark, [-0.16, 0.35, 0], [0.23, 0.62, 0.26]);
  addPart(dark, [0.16, 0.35, 0], [0.23, 0.62, 0.26]);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  context.fillStyle = 'rgba(20,27,24,.82)';
  context.fillRect(8, 8, 240, 48);
  context.strokeStyle = '#e5d7a6';
  context.strokeRect(8, 8, 240, 48);
  context.fillStyle = '#fff8e4';
  context.font = 'bold 28px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(player.name.slice(0, 16), 128, 33, 224);
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true }));
  label.position.y = 2.35;
  label.scale.set(2.2, 0.55, 1);
  group.add(label);
  group.userData.materials = [tunic, skin, dark, label.material];
  group.userData.labelTexture = label.material.map;
  remotePlayerObjects.add(group);
  return group;
}
function updateRemotePlayers(players) {
  const seen = new Set();
  for (const player of players) {
    if (!player || typeof player.id !== 'string' || player.id === lanRoom?.playerId) continue;
    seen.add(player.id);
    let group = remotePlayers.get(player.id);
    if (!group) {
      group = makeRemoteAvatar(player);
      remotePlayers.set(player.id, group);
    }
    group.position.set(player.x, player.y, player.z);
    group.rotation.y = player.yaw;
  }
  for (const [id, group] of remotePlayers) {
    if (seen.has(id)) continue;
    remotePlayerObjects.remove(group);
    group.userData.labelTexture?.dispose();
    group.userData.materials?.forEach((material) => material.dispose());
    remotePlayers.delete(id);
  }
}
async function hostLanWorld() {
  const button = document.querySelector('#host-lan-button');
  let createdRoom = null;
  const baseUrl = window.location.origin;
  button.disabled = true;
  updateLanMessage('Creating a private LAN room…');
  try {
    const info = await lanRequest(baseUrl, '/api/lan/info');
    const room = await lanRequest(baseUrl, '/api/lan/rooms', {});
    createdRoom = room;
    const addresses = info.addresses.map((address) => `http://${address}:${info.port}`);
    document.querySelector('#lan-server-address').value = addresses[0] ?? baseUrl;
    const joined = await lanRequest(baseUrl, `/api/lan/rooms/${room.code}/join`, {
      name: localPlayerName(),
      hostToken: room.hostToken,
      world: lanWorldSnapshot()
    });
    lanRoom = { baseUrl, code: room.code, hostToken: room.hostToken, playerId: joined.playerId, resumeToken: joined.resumeToken, name: localPlayerName(), isHost: true };
    persistLanSession(lanRoom);
    lanSequence = joined.sequence;
    updateWorldHud();
    document.querySelector('#lan-room-code').value = room.code;
    document.querySelector('#lan-room-display').textContent = room.code;
    document.querySelector('#lan-address-list').textContent = addresses.length
      ? `On the same Wi-Fi, open ${addresses.join('  ·  ')} and enter this room code.`
      : `Open ${baseUrl} on the host device and enter this room code.`;
    document.querySelector('#lan-share-card').hidden = false;
    document.querySelector('#host-lan-button').hidden = true;
    document.querySelector('#reconnect-lan-button').hidden = true;
    document.querySelector('#enter-lan-button').hidden = false;
    document.querySelector('#disconnect-lan-button').hidden = false;
    updateLanMessage('Room created. Share the address and code, then enter the world.');
    startLanSync();
  } catch (error) {
    let message = error.message;
    if (createdRoom) {
      try {
        await lanRequest(baseUrl, `/api/lan/rooms/${createdRoom.code}/leave`, { hostToken: createdRoom.hostToken });
      } catch (cleanupError) {
        message += ` Room cleanup also failed: ${cleanupError.message}`;
      }
    }
    updateLanMessage(message);
  } finally {
    button.disabled = false;
  }
}
async function joinLanWorld() {
  const button = document.querySelector('#join-lan-button');
  const code = document.querySelector('#lan-room-code').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 6) {
    updateLanMessage('Enter the six-character room code from the host.');
    return;
  }
  button.disabled = true;
  updateLanMessage('Connecting to the LAN host…');
  try {
    const baseUrl = lanBaseAddress();
    const joined = await lanRequest(baseUrl, `/api/lan/rooms/${code}/join`, { name: localPlayerName() });
    lanRoom = { baseUrl, code, playerId: joined.playerId, resumeToken: joined.resumeToken, name: localPlayerName(), isHost: false };
    persistLanSession(lanRoom);
    lanSequence = joined.sequence;
    applyLanWorldSnapshot(joined.world);
    updateRemotePlayers(joined.players);
    document.querySelector('#lan-room-display').textContent = code;
    document.querySelector('#lan-share-card').hidden = false;
    document.querySelector('#host-lan-button').hidden = true;
    document.querySelector('#reconnect-lan-button').hidden = true;
    document.querySelector('#enter-lan-button').hidden = false;
    document.querySelector('#disconnect-lan-button').hidden = false;
    updateLanMessage(`Connected to ${joined.world.name}. Click Enter LAN World to play.`);
    startLanSync();
  } catch (error) {
    updateLanMessage(error.message);
  } finally {
    button.disabled = false;
  }
}
async function resumeLanSession(session, startSync = true) {
  const payload = {
    name: session.name || localPlayerName(),
    resumeToken: session.resumeToken,
    ...(session.isHost ? { hostToken: session.hostToken } : {})
  };
  const joined = await lanRequest(session.baseUrl, `/api/lan/rooms/${session.code}/join`, payload);
  session.playerId = joined.playerId;
  session.resumeToken = joined.resumeToken;
  lanRoom = session;
  lanSequence = joined.sequence;
  lanFailures = 0;
  applyLanWorldSnapshot(joined.world);
  updateRemotePlayers(joined.players);
  persistLanSession(session);
  document.querySelector('#lan-server-address').value = session.baseUrl;
  document.querySelector('#lan-room-code').value = session.code;
  document.querySelector('#lan-player-name').value = session.name;
  document.querySelector('#lan-room-display').textContent = session.code;
  document.querySelector('#lan-share-card').hidden = false;
  document.querySelector('#host-lan-button').hidden = true;
  document.querySelector('#reconnect-lan-button').hidden = true;
  document.querySelector('#enter-lan-button').hidden = false;
  document.querySelector('#disconnect-lan-button').hidden = false;
  updateWorldHud();
  updateLanMessage(`Reconnected to room ${session.code}.`);
  if (startSync) startLanSync();
}
async function reconnectLanSession() {
  const button = document.querySelector('#reconnect-lan-button');
  const session = readStoredLanSession();
  if (!session) {
    updateLanMessage('There is no saved LAN session to reconnect.');
    updateLanReconnectButton();
    return;
  }
  button.disabled = true;
  updateLanMessage(`Reconnecting to room ${session.code}…`);
  try {
    await resumeLanSession(session);
  } catch (error) {
    updateLanMessage(`Could not reconnect: ${error.message}`);
  } finally {
    button.disabled = false;
  }
}
function startLanSync() {
  clearInterval(lanSyncTimer);
  lanSyncTimer = setInterval(syncLanState, 200);
  syncLanState();
}
async function syncLanState() {
  if (!lanRoom || lanSyncInFlight) return;
  const session = lanRoom;
  lanSyncInFlight = true;
  const batch = outgoingLanBlocks.splice(0, 32);
  try {
    const result = await lanRequest(session.baseUrl, `/api/lan/rooms/${session.code}/sync`, {
      playerId: session.playerId,
      since: lanSequence,
      position: { x: player.x, y: player.y, z: player.z, yaw: player.yaw },
      updates: batch,
      timeOfDay: session.isHost ? worldTime : undefined
    });
    if (lanRoom !== session) return;
    lanFailures = 0;
    lanSequence = result.sequence;
    if (result.resync && !session.isHost) applyLanWorldSnapshot(result.resync);
    for (const event of result.events) {
      if (event.type === 'block' && event.playerId !== session.playerId) {
        setBlock(event.x, event.y, event.z, event.kind, false);
        if (isFluidBlock(event.kind)) activeWorld.fluidLevels[keyOf(event.x, event.y, event.z)] = event.fluidLevel ?? 0;
      }
    }
    if (!session.isHost && Number.isFinite(result.timeOfDay)) {
      const difference = Math.abs(((result.timeOfDay - worldTime + 1.5) % 1) - 0.5);
      if (difference > 0.01) setWorldTime(result.timeOfDay, true);
    }
    updateRemotePlayers(result.players);
    const count = result.players.length + 1;
    updateLanMessage(`Connected · ${count} / 8 players${session.isHost ? ' · HOST' : ''}`);
  } catch (error) {
    if (lanRoom !== session) return;
    outgoingLanBlocks.unshift(...batch);
    lanFailures += 1;
    if (lanFailures >= 2 && session.resumeToken) {
      try {
        await resumeLanSession(session, false);
        return;
      } catch (reconnectError) {
        updateLanMessage(`LAN reconnect failed (${lanFailures}/5): ${reconnectError.message}`);
      }
    }
    updateLanMessage(`LAN connection issue (${lanFailures}/5): ${error.message}`);
    if (lanFailures >= 5) {
      await disconnectLanRoom(false);
      updateLanReconnectButton();
      updateLanMessage('Connection lost. Use Reconnect to Last Room if the host is still online.');
    }
  } finally {
    lanSyncInFlight = false;
  }
}
async function disconnectLanRoom(sendLeave = true) {
  if (!lanRoom) return;
  const session = lanRoom;
  lanRoom = null;
  document.querySelector('#play-mode-label').textContent = 'SINGLEPLAYER';
  clearInterval(lanSyncTimer);
  lanSyncTimer = null;
  lanSyncInFlight = false;
  lanSequence = 0;
  lanFailures = 0;
  outgoingLanBlocks.length = 0;
  updateRemotePlayers([]);
  let cleanupError = null;
  if (sendLeave) {
    try {
      await lanRequest(session.baseUrl, `/api/lan/rooms/${session.code}/leave`, session.isHost
        ? { hostToken: session.hostToken }
        : { playerId: session.playerId });
    } catch (error) {
      cleanupError = error.message;
    }
  }
  document.querySelector('#lan-share-card').hidden = true;
  document.querySelector('#host-lan-button').hidden = false;
  document.querySelector('#enter-lan-button').hidden = true;
  document.querySelector('#disconnect-lan-button').hidden = true;
  document.querySelector('#join-lan-button').disabled = false;
  if (sendLeave) clearStoredLanSession(session);
  updateLanReconnectButton();
  updateLanMessage(cleanupError ? `Disconnected locally. Host cleanup failed: ${cleanupError}` : 'Disconnected from the LAN room.');
}
function enterLanWorld() {
  if (!lanRoom) return;
  if (!worldGenerated) activateWorld(activeWorld);
  if (!gameStarted && mobs.length === 0) resetMobs();
  gameStarted = true;
  if (activeWorld.mode === 'survival' && activeWorld.health <= 0) showDeathScreen();
  else enterWorld();
}
async function findLanAddress() {
  try {
    const info = await lanRequest(window.location.origin, '/api/lan/info');
    const address = info.addresses[0];
    document.querySelector('#lan-server-address').value = address ? `http://${address}:${info.port}` : window.location.origin;
    updateLanMessage(address ? `LAN address found: ${address}:${info.port}` : 'No external LAN address found. Check that the host is on Wi-Fi or Ethernet.');
  } catch (error) {
    updateLanMessage(error.message);
  }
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
    info.textContent = `${world.mode === 'creative' ? 'Creative' : 'Survival'} · ${world.difficulty} · ${world.radius * 2} × ${world.radius * 2}`;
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
  document.querySelector('#world-difficulty-input').value = editing ? world.difficulty : 'normal';
  document.querySelector('#world-size-input').value = String(editing ? world.radius : DEFAULT_NEW_WORLD_RADIUS);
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
  if (worldGenerated) capturePlayerPosition(activeWorld);
  activeWorld = world;
  activeWorldId = world.id;
  selectedWorldId = world.id;
  generateWorld(world);
  rebuildWorld();
  const radius = world.radius ?? WORLD_RADIUS;
  worldGenerated = true;
  world.spawn.x = THREE.MathUtils.clamp(world.spawn.x, -radius + 0.5, radius - 0.5);
  world.spawn.z = THREE.MathUtils.clamp(world.spawn.z, -radius + 0.5, radius - 0.5);
  restorePlayerPosition(world);
  worldTime = world.timeOfDay ?? 0.28;
  isNight = worldTime > 0.72 || worldTime < 0.22;
  displayedMinute = -1;
  playerDead = world.mode === 'survival' && world.health <= 0;
  mobSpawnTimer = 0;
  sprintDrainTimer = 0;
  creativeFlying = false;
  lastSpaceTapAt = 0;
  hungerDrainTimer = 0;
  regenerationTimer = 0;
  starvationTimer = 0;
  fluidDamageTimer = 0;
  fluidFlowTimer = 0;
  lavaFlowTimer = 0;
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
  document.querySelector('#play-mode-label').textContent = lanRoom ? 'LAN MULTIPLAYER' : 'SINGLEPLAYER';
  document.querySelector('#coordinates').textContent = `0, 0 · ${biomeAt(0, 0, activeWorld.seed).label.toUpperCase()}`;
  updateSurvivalHud();
}
function updateSurvivalHud() {
  const status = document.querySelector('#survival-status');
  status.hidden = activeWorld.mode !== 'survival';
  document.querySelector('#experience-status').hidden = activeWorld.mode !== 'survival';
  document.querySelector('#health-value').textContent = `${Math.ceil(activeWorld.health)} / 20`;
  document.querySelector('#hunger-value').textContent = `${Math.ceil(activeWorld.hunger)} / 20`;
  document.querySelector('#health-fill').style.width = `${activeWorld.health / 20 * 100}%`;
  document.querySelector('#hunger-fill').style.width = `${activeWorld.hunger / 20 * 100}%`;
  updateExperienceHud();
  updateDayLabel();
}
function experienceProgress(total) {
  let level = 0;
  let remaining = total;
  let needed = 10;
  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = 10 + level * 5;
  }
  return { level, current: remaining, needed };
}
function updateExperienceHud() {
  const { level, current, needed } = experienceProgress(activeWorld.experience ?? 0);
  document.querySelector('#experience-level').textContent = `LEVEL ${level}`;
  document.querySelector('#experience-fill').style.width = `${current / needed * 100}%`;
  document.querySelector('#experience-value').textContent = `${current} / ${needed} XP`;
}
function awardExperience(amount) {
  if (activeWorld.mode !== 'survival' || amount <= 0) return false;
  const previousLevel = experienceProgress(activeWorld.experience ?? 0).level;
  activeWorld.experience = Math.min(1_000_000, (activeWorld.experience ?? 0) + amount);
  const nextLevel = experienceProgress(activeWorld.experience).level;
  updateExperienceHud();
  queueWorldSave();
  if (nextLevel > previousLevel) {
    playGameSound('level');
  }
  return nextLevel > previousLevel;
}
function updateDayLabel() {
  const minuteOfDay = Math.floor(worldTime * 1440) % 1440;
  if (displayedMinute === minuteOfDay) return;
  displayedMinute = minuteOfDay;
  const hours = Math.floor(minuteOfDay / 60).toString().padStart(2, '0');
  const minutes = (minuteOfDay % 60).toString().padStart(2, '0');
  const phase = isNight ? 'NIGHT' : 'DAY';
  daytimeLabel.textContent = `${phase} · ${hours}:${minutes}`;
  worldClockValue.textContent = `World clock · ${phase.toLowerCase()} · ${hours}:${minutes}`;
}
function surfaceAt(x, z) {
  const blockX = Math.floor(x);
  const blockZ = Math.floor(z);
  const columnKey = keyOf(blockX, 0, blockZ);
  if (surfaceCache.has(columnKey)) return surfaceCache.get(columnKey);
  for (let y = 64; y >= 0; y -= 1) {
    const block = getBlock(blockX, y, blockZ);
    if (block && !isFluidBlock(block)) {
      const surface = { y: y + 1, block, blockX, blockZ };
      surfaceCache.set(columnKey, surface);
      return surface;
    }
  }
  surfaceCache.set(columnKey, null);
  return null;
}
function mobSpawnPoint(minDistance, maxDistance) {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const angle = Math.random() * Math.PI * 2;
    const distance = minDistance + Math.random() * (maxDistance - minDistance);
    const x = player.x + Math.cos(angle) * distance;
    const z = player.z + Math.sin(angle) * distance;
    const radius = activeWorld.radius ?? WORLD_RADIUS;
    if (Math.abs(x) > radius - 2 || Math.abs(z) > radius - 2) continue;
    const surface = surfaceAt(x, z);
    if (!surface || !['grass', 'dirt', 'sand', 'snow', 'clay'].includes(surface.block)) continue;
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
  const hostile = hostileMobKinds.has(type);
  const health = type === 'skeleton' ? 12 : type === 'zombie' ? 10 : type === 'chicken' ? 4 : 6;
  const mob = {
    id: nextMobId++,
    type,
    health,
    maxHealth: health,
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
  if (hostile) {
    const head = type === 'zombie' ? mobMaterials.zombieHead : mobMaterials.skeleton;
    const body = type === 'zombie' ? mobMaterials.zombieBody : mobMaterials.skeletonShadow;
    const legs = type === 'zombie' ? mobMaterials.zombieLegs : mobMaterials.skeleton;
    addMobPart(mob.group, mob, head, [0, 1.55, 0], [0.55, 0.55, 0.55]);
    addMobPart(mob.group, mob, body, [0, 0.95, 0], [0.62, 0.68, 0.34]);
    addMobPart(mob.group, mob, body, [-0.43, 0.97, 0], [0.24, 0.72, 0.25], mob.arms);
    addMobPart(mob.group, mob, body, [0.43, 0.97, 0], [0.24, 0.72, 0.25], mob.arms);
    addMobPart(mob.group, mob, legs, [-0.17, 0.36, 0], [0.25, 0.68, 0.28], mob.legs);
    addMobPart(mob.group, mob, legs, [0.17, 0.36, 0], [0.25, 0.68, 0.28], mob.legs);
    if (type === 'skeleton') {
      addMobPart(mob.group, mob, mobMaterials.skeletonEye, [-0.13, 1.59, 0.286], [0.08, 0.08, 0.025]);
      addMobPart(mob.group, mob, mobMaterials.skeletonEye, [0.13, 1.59, 0.286], [0.08, 0.08, 0.025]);
    }
  } else if (type === 'chicken') {
    addMobPart(mob.group, mob, mobMaterials.chicken, [0, 0.47, 0], [0.55, 0.46, 0.46]);
    addMobPart(mob.group, mob, mobMaterials.chicken, [0, 0.78, 0.28], [0.32, 0.32, 0.32]);
    addMobPart(mob.group, mob, mobMaterials.chickenBeak, [0, 0.7, 0.5], [0.19, 0.11, 0.18]);
    addMobPart(mob.group, mob, mobMaterials.chickenComb, [0, 0.99, 0.27], [0.12, 0.15, 0.11]);
    for (const x of [-0.32, 0.32]) {
      addMobPart(mob.group, mob, mobMaterials.chickenWing, [x, 0.49, 0.02], [0.16, 0.27, 0.34]);
      addMobPart(mob.group, mob, mobMaterials.chickenLegs, [x * 0.45, 0.16, 0.02], [0.08, 0.24, 0.08], mob.legs);
    }
  } else {
    const animal = type === 'sheep';
    const cow = type === 'cow';
    const body = animal ? mobMaterials.sheep : cow ? mobMaterials.cow : mobMaterials.pig;
    const face = animal ? mobMaterials.sheepFace : cow ? mobMaterials.cowFace : mobMaterials.pigFace;
    addMobPart(mob.group, mob, body, [0, cow ? 0.7 : 0.62, 0], cow ? [1.1, 0.76, 0.72] : [0.92, 0.62, 0.58]);
    addMobPart(mob.group, mob, face, [0, 0.72, cow ? 0.52 : 0.46], [0.42, 0.42, 0.36]);
    if (cow) {
      addMobPart(mob.group, mob, mobMaterials.cowPatch, [-0.28, 0.86, 0.18], [0.24, 0.22, 0.08]);
      addMobPart(mob.group, mob, mobMaterials.cowPatch, [0.3, 0.55, -0.16], [0.28, 0.24, 0.08]);
    }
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
  spawnMob('cow', 12, 21);
  spawnMob('chicken', 7, 13);
}
function damagePlayer(amount) {
  if (activeWorld.mode !== 'survival') return;
  activeWorld.health = Math.max(0, activeWorld.health - amount);
  updateSurvivalHud();
  queueWorldSave();
  if (activeWorld.health === 0) showDeathScreen();
}
function updateSurvival(delta) {
  if (activeWorld.mode !== 'survival' || playerDead) return;
  hungerDrainTimer += delta;
  if (hungerDrainTimer >= 60) {
    hungerDrainTimer %= 60;
    if (activeWorld.hunger > 0) {
      activeWorld.hunger = Math.max(0, activeWorld.hunger - 1);
      queueWorldSave();
      updateSurvivalHud();
    }
  }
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
  worldTime = (worldTime + delta / dayLength) % 1;
  activeWorld.timeOfDay = worldTime;
  timeSaveTimer += delta;
  if (timeSaveTimer >= 10) {
    timeSaveTimer %= 10;
    queueWorldSave();
  }
  isNight = worldTime > 0.72 || worldTime < 0.22;
  const sunElevation = Math.sin((worldTime - 0.25) * Math.PI * 2);
  const darkness = sunElevation < -0.15 ? 0.72 : THREE.MathUtils.clamp((0.2 - sunElevation) * 0.55, 0, 0.4);
  scene.background.copy(daySkyColor).lerp(nightSkyColor, darkness);
  scene.fog.color.copy(scene.background);
  hemisphereLight.intensity = THREE.MathUtils.lerp(2.15, 0.72, darkness);
  sun.intensity = THREE.MathUtils.lerp(2.6, 0.2, darkness);
  sun.position.set(Math.cos((worldTime - 0.25) * Math.PI * 2) * 35, sunElevation * 55, 24);
  updateDayLabel();
}
function setWorldTime(time, fromNetwork = false) {
  if (lanRoom && !lanRoom.isHost && !fromNetwork) {
    notify('Only the LAN host can change world time');
    return;
  }
  worldTime = (time + 1) % 1;
  activeWorld.timeOfDay = worldTime;
  isNight = worldTime > 0.72 || worldTime < 0.22;
  displayedMinute = -1;
  timeSaveTimer = 0;
  queueWorldSave();
  updateDayNight(0);
}
function showDeathScreen() {
  if (playerDead) return;
  playerDead = true;
  keys.clear();
  document.querySelector('#death-world-name').textContent = activeWorld.name;
  document.querySelector('#death-message').textContent = `You fell in ${activeWorld.name}. Your inventory is safe; return to your world spawn when ready.`;
  document.querySelector('#death-screen').hidden = false;
  if (locked) document.exitPointerLock();
}
function respawnFromDeath() {
  if (!playerDead) return;
  activeWorld.health = 20;
  activeWorld.hunger = Math.max(6, activeWorld.hunger);
  player.x = activeWorld.spawn.x;
  player.z = activeWorld.spawn.z;
  player.y = findSpawnHeight(activeWorld);
  player.vy = 0;
  player.grounded = false;
  playerDead = false;
  document.querySelector('#death-screen').hidden = true;
  updateSurvivalHud();
  queueWorldSave();
  updateCamera();
  enterWorld();
}
function updateMobs(delta) {
  if (playerDead) return;
  playerAttackTimer = Math.max(0, playerAttackTimer - delta);
  if (activeWorld.mode === 'survival') {
    mobSpawnTimer += delta;
    const difficulty = activeWorld.difficulty ?? 'normal';
    const hostileCount = mobs.filter((mob) => hostileMobKinds.has(mob.type)).length;
    const hostileCap = difficulty === 'hard' ? 7 : difficulty === 'normal' ? 5 : 0;
    if (isNight && hostileCap && hostileCount < hostileCap && mobSpawnTimer >= (difficulty === 'hard' ? 6 : 9)) {
      if (spawnMob(Math.random() < 0.58 ? 'zombie' : 'skeleton', 12, 25)) mobSpawnTimer = 0;
    } else if (!isNight && mobs.filter((mob) => !hostileMobKinds.has(mob.type)).length < 9 && mobSpawnTimer >= 18) {
      const animals = ['sheep', 'pig', 'cow', 'chicken'];
      if (spawnMob(animals[Math.floor(Math.random() * animals.length)], 8, 18)) mobSpawnTimer = 0;
    }
  }
  for (const mob of [...mobs]) {
    let moving = false;
    const hostile = hostileMobKinds.has(mob.type);
    const difficultySpeed = activeWorld.difficulty === 'hard' ? 1.18 : 1;
    const speed = hostile ? (mob.type === 'skeleton' ? 1.42 : 1.22) * difficultySpeed : mob.type === 'chicken' ? 0.78 : 0.65;
    const dx = player.x - mob.x;
    const dz = player.z - mob.z;
    const distance = Math.hypot(dx, dz);
    if (hostile && activeWorld.mode === 'survival' && activeWorld.difficulty !== 'peaceful' && isNight && distance < 25) {
      mob.yaw = Math.atan2(dx, dz);
      if (distance > 1.4) {
        mob.wanderAngle = mob.yaw;
        moving = true;
      } else {
        mob.attackTimer -= delta;
        if (mob.attackTimer <= 0) {
          mob.attackTimer = mob.type === 'skeleton' ? 1.7 : 1.35;
          damagePlayer(activeWorld.difficulty === 'hard' ? 3 : 2);
        }
      }
      if (playerDead) break;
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
        ['grass', 'dirt', 'sand', 'snow', 'clay'].includes(surface.block) &&
        !getBlock(surface.blockX, surface.y, surface.blockZ) &&
        !getBlock(surface.blockX, surface.y + 1, surface.blockZ)) {
        mob.x = nextX;
        mob.z = nextZ;
        mob.y = surface.y;
      } else if (!hostile || distance >= 1.4) {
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
  const weapon = activeWorld.inventorySlots[selectedHotbarSlot]?.kind;
  const weaponDamage = weapon === 'woodenSword' ? 4 : weapon === 'stoneSword' ? 6 : 3;
  mob.health -= weaponDamage;
  damageTool(weapon);
  playGameSound('hit');
  notify(`${mob.type.toUpperCase()} · ${Math.max(0, mob.health)} HP`);
  if (mob.health > 0) return;
  mob.group.removeFromParent();
  mobs.splice(mobs.indexOf(mob), 1);
  targetMob = null;
  const drops = mob.type === 'zombie' ? [['rottenFlesh', 1 + Math.floor(Math.random() * 2)]]
    : mob.type === 'skeleton' ? [['bone', 1 + Math.floor(Math.random() * 2)]]
      : mob.type === 'sheep' ? [['wool', 1 + Math.floor(Math.random() * 2)], ['rawMeat', 1]]
        : mob.type === 'cow' ? [['rawMeat', 1 + Math.floor(Math.random() * 2)], ['leather', 1 + Math.floor(Math.random() * 2)]]
          : mob.type === 'chicken' ? [['rawMeat', 1], ['feather', 1 + Math.floor(Math.random() * 2)]]
            : [['rawMeat', 1 + Math.floor(Math.random() * 2)]];
  if (activeWorld.mode === 'survival') {
    const collected = drops.filter(([kind, count]) => collectBlock(kind, count)).map(([kind]) => blockLabels[kind]);
    const experience = hostileMobKinds.has(mob.type) ? 5 : 2;
    const leveledUp = awardExperience(experience);
    notify(leveledUp ? `LEVEL UP · +${experience} XP · ${collected.join(', ')}` :
      collected.length ? `+${experience} XP · ${collected.join(', ')}` : `+${experience} XP · Inventory full`);
  } else {
    notify(`${mob.type.toUpperCase()} defeated`);
  }
}
function eatSelectedFood() {
  const slot = activeWorld.inventorySlots[selectedHotbarSlot];
  if (!slot || !foodKinds.has(slot.kind)) return false;
  if (activeWorld.mode !== 'survival') return false;
  if (activeWorld.hunger >= 20) {
    notify('You are not hungry');
    return true;
  }
  const nutrition = slot.kind === 'rawMeat' ? 6 : slot.kind === 'berries' ? 4 : 3;
  activeWorld.hunger = Math.min(20, activeWorld.hunger + nutrition);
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
    slot.dataset.itemGroup = kind ? itemMetadata(kind).group : 'empty';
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
  if (!document.querySelector('#view-inventory').hidden) renderItemInspector();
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
function inventoryCount(kind) {
  return activeWorld.inventorySlots.reduce((total, slot) => total + (slot?.kind === kind ? slot.count : 0), 0);
}
function hasInventoryCapacity(kind, count) {
  let remaining = count;
  for (const slot of activeWorld.inventorySlots) {
    if (slot?.kind !== kind || slot.count >= STACK_SIZE) continue;
    remaining -= Math.min(remaining, STACK_SIZE - slot.count);
    if (remaining <= 0) return true;
  }
  const emptySlots = activeWorld.inventorySlots.filter((slot) => !slot).length;
  return remaining <= emptySlots * STACK_SIZE;
}
function canCraft(recipe) {
  return !inventoryCursor &&
    (!recipe.station || activeStationKind === recipe.station) &&
    getCraftingGrid().every((slot) => !slot) &&
    findRecipePlacement(recipe, craftingGridSize()) !== null &&
    recipe.ingredients.every((ingredient) => inventoryCount(ingredient.kind) >= ingredient.count);
}
function getCraftingGrid() {
  if (!Array.isArray(activeWorld.craftingGrid) || activeWorld.craftingGrid.length !== 9) {
    activeWorld.craftingGrid = emptyCraftingGrid();
  }
  return activeWorld.craftingGrid;
}
function craftingGridSize() {
  return activeStationKind === 'craftingTable' ? 3 : 2;
}
function recipePatterns(recipe) {
  return recipe.patterns ?? [recipe.pattern];
}
function findRecipePlacement(recipe, gridSize, grid = null) {
  if ((recipe.station && activeStationKind !== recipe.station) || recipe.gridSize > gridSize) return null;
  for (const pattern of recipePatterns(recipe)) {
    const occupied = pattern.flatMap((kind, index) => kind ? [{ kind, x: index % recipe.gridSize, y: Math.floor(index / recipe.gridSize) }] : []);
    if (!occupied.length) continue;
    const minX = Math.min(...occupied.map((item) => item.x));
    const maxX = Math.max(...occupied.map((item) => item.x));
    const minY = Math.min(...occupied.map((item) => item.y));
    const maxY = Math.max(...occupied.map((item) => item.y));
    const width = maxX - minX + 1;
    const height = maxY - minY + 1;
    for (let offsetY = 0; offsetY <= gridSize - height; offsetY += 1) {
      for (let offsetX = 0; offsetX <= gridSize - width; offsetX += 1) {
        const placements = [];
        let matches = true;
        for (let y = 0; y < gridSize && matches; y += 1) {
          for (let x = 0; x < gridSize; x += 1) {
            const recipeX = x - offsetX + minX;
            const recipeY = y - offsetY + minY;
            const expected = x >= offsetX && x < offsetX + width && y >= offsetY && y < offsetY + height
              ? pattern[recipeY * recipe.gridSize + recipeX]
              : null;
            const index = y * gridSize + x;
            const slot = grid?.[index];
            if (expected) {
              if (grid && (slot?.kind !== expected || slot.count < 1)) matches = false;
              placements.push({ index, kind: expected });
            } else if (slot) {
              matches = false;
            }
            if (!matches) break;
          }
        }
        if (matches) return placements;
      }
    }
  }
  return null;
}
function findGridRecipe() {
  const grid = getCraftingGrid();
  const gridSize = craftingGridSize();
  for (const recipe of craftRecipes) {
    const placements = findRecipePlacement(recipe, gridSize, grid);
    if (placements) return { recipe, placements };
  }
  return null;
}
function canCraftGridRecipe() {
  const match = findGridRecipe();
  return !inventoryCursor && match && hasInventoryCapacity(match.recipe.output, match.recipe.count) ? match : null;
}
function craftGridRecipe() {
  const match = canCraftGridRecipe();
  if (!match) return;
  const { recipe, placements } = match;
  const grid = getCraftingGrid();
  for (const placement of placements) {
    const slot = grid[placement.index];
    slot.count -= 1;
    if (!slot.count) grid[placement.index] = null;
  }
  if (!insertInventoryStack({ kind: recipe.output, count: recipe.count })) {
    throw new Error(`Could not add crafted ${recipe.output} to the inventory.`);
  }
  queueWorldSave();
  renderHotbar();
  renderInventory();
}
const pickaxeTier = { woodenPickaxe: 1, stonePickaxe: 2, ironPickaxe: 3, diamondPickaxe: 4 };
const requiredMiningTier = { stone: 1, cobble: 1, coal: 1, copper: 1, iron: 2, gold: 3, diamond: 3, obsidian: 4 };
function miningTier() {
  return pickaxeTier[activeWorld.inventorySlots[selectedHotbarSlot]?.kind] ?? 0;
}
function damageTool(kind) {
  const maximum = toolMaxDurability[kind];
  if (activeWorld.mode !== 'survival' || !maximum) return;
  activeWorld.toolDurability ??= {};
  const current = activeWorld.toolDurability[kind] ?? maximum;
  if (current > 1) {
    activeWorld.toolDurability[kind] = current - 1;
  } else {
    delete activeWorld.toolDurability[kind];
    const slot = activeWorld.inventorySlots[selectedHotbarSlot];
    if (slot?.kind === kind) {
      slot.count -= 1;
      if (slot.count <= 0) activeWorld.inventorySlots[selectedHotbarSlot] = null;
    }
    notify(`${blockLabels[kind]} broke`);
  }
  queueWorldSave();
  renderHotbar();
  if (!document.querySelector('#view-inventory').hidden) renderInventory();
}
function craftRecipe(recipeId) {
  const recipe = craftRecipes.find((item) => item.id === recipeId);
  if (!recipe || !canCraft(recipe)) {
    document.querySelector('#inventory-message').textContent = inventoryCursor
      ? 'Place the held stack before crafting.'
      : recipe?.station && activeStationKind !== recipe.station
        ? 'Use a crafting table for tools and weapons.'
        : 'Missing ingredients, clear the grid, or use the right workstation.';
    return;
  }
  const placements = findRecipePlacement(recipe, craftingGridSize());
  if (!placements) return;
  for (const ingredient of recipe.ingredients) consumeInventory(ingredient.kind, ingredient.count);
  for (const placement of placements) getCraftingGrid()[placement.index] = { kind: placement.kind, count: 1 };
  queueWorldSave();
  renderInventory();
  document.querySelector('#inventory-message').textContent = `${recipe.label} loaded into the crafting grid. Click the result to craft.`;
}
function consumeInventory(kind, count) {
  let remaining = count;
  for (let index = 0; index < activeWorld.inventorySlots.length && remaining > 0; index += 1) {
    const slot = activeWorld.inventorySlots[index];
    if (slot?.kind !== kind) continue;
    const used = Math.min(remaining, slot.count);
    slot.count -= used;
    remaining -= used;
    if (!slot.count) activeWorld.inventorySlots[index] = null;
  }
  if (remaining > 0) throw new Error(`Not enough ${kind} in inventory to consume ${count}.`);
}
function canSmelt(recipe) {
  return activeStationKind === 'furnace' && !inventoryCursor &&
    inventoryCount(recipe.input) > 0 && inventoryCount('coal') > 0 &&
    hasInventoryCapacity(recipe.output, 1);
}
function smeltRecipe(recipeId) {
  const recipe = smeltingRecipes.find((item) => item.id === recipeId);
  if (!recipe || !canSmelt(recipe)) {
    document.querySelector('#inventory-message').textContent = 'A furnace needs one ore or sand and one coal.';
    return;
  }
  consumeInventory(recipe.input, 1);
  consumeInventory('coal', 1);
  if (!insertInventoryStack({ kind: recipe.output, count: 1 })) {
    throw new Error(`Could not add smelted ${recipe.output} to the inventory.`);
  }
  queueWorldSave();
  renderHotbar();
  renderInventory();
  document.querySelector('#inventory-message').textContent = `Smelted ${blockLabels[recipe.output]}.`;
}
function collectBlock(kind, count = 1) {
  if (!kind || activeWorld.mode === 'creative') return true;
  if (!hasInventoryCapacity(kind, count) || !insertInventoryStack({ kind, count })) return false;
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
  inspectedInventoryIndex = selectedHotbarSlot;
  renderHotbar();
}
function renderInventorySlot(container, index, hotbar = false) {
  const item = activeWorld.inventorySlots[index];
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `inventory-slot${item ? '' : ' empty-slot'}${hotbar && index === selectedHotbarSlot ? ' selected' : ''}`;
  button.dataset.inventorySlot = String(index);
  button.dataset.itemGroup = item ? itemMetadata(item.kind).group : 'empty';
  const toolMaximum = item ? toolMaxDurability[item.kind] : null;
  const toolRemaining = toolMaximum ? activeWorld.toolDurability[item.kind] ?? toolMaximum : null;
  const durabilityText = toolMaximum ? `, durability ${toolRemaining}/${toolMaximum}` : '';
  button.setAttribute('aria-label', item ? `${blockLabels[item.kind]}, ${activeWorld.mode === 'creative' ? 'unlimited' : item.count}${durabilityText}` : `Empty slot ${index + 1}`);
  button.title = item ? `${blockLabels[item.kind]} × ${item.count}${toolMaximum ? ` · ${toolRemaining}/${toolMaximum} durability` : ''}` : 'Empty slot';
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
    if (toolMaximum && activeWorld.mode === 'survival') {
      const durability = document.createElement('span');
      durability.className = 'tool-durability';
      const fill = document.createElement('i');
      fill.style.width = `${toolRemaining / toolMaximum * 100}%`;
      durability.append(fill);
      button.append(durability);
    }
  }
  button.addEventListener('click', () => {
    inspectedInventoryIndex = index;
    moveInventoryStack(index, 'left');
  });
  button.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    inspectedInventoryIndex = index;
    moveInventoryStack(index, 'right');
  });
  container.append(button);
}
function renderItemInspector() {
  const card = document.querySelector('#inventory-item-card');
  if (!card) return;
  const item = inventoryCursor ?? activeWorld.inventorySlots[inspectedInventoryIndex] ??
    activeWorld.inventorySlots[selectedHotbarSlot] ?? activeWorld.inventorySlots.find(Boolean);
  const icon = document.querySelector('#item-detail-icon');
  if (!item) {
    card.dataset.itemGroup = 'empty';
    icon.className = 'block-icon';
    document.querySelector('#item-detail-category').textContent = 'ITEM INSPECTOR';
    document.querySelector('#item-detail-name').textContent = 'Select an item';
    document.querySelector('#item-detail-description').textContent = 'Choose a slot to inspect its use, material, and stack.';
    document.querySelector('#item-detail-stack').textContent = '—';
    document.querySelector('#item-detail-type').textContent = '—';
    document.querySelector('#item-detail-art-count').textContent = '';
    return;
  }
  const detail = itemMetadata(item.kind);
  card.dataset.itemGroup = detail.group;
  icon.className = `block-icon ${item.kind}-icon`;
  document.querySelector('#item-detail-category').textContent = detail.category;
  document.querySelector('#item-detail-name').textContent = blockLabels[item.kind];
  document.querySelector('#item-detail-description').textContent = detail.description;
  document.querySelector('#item-detail-stack').textContent = activeWorld.mode === 'creative' ? '∞' : String(item.count);
  document.querySelector('#item-detail-type').textContent = detail.type;
  document.querySelector('#item-detail-art-count').textContent = activeWorld.mode === 'creative' ? '∞' : String(item.count);
}
function moveCraftingGrid(index, button = 'left') {
  const grid = getCraftingGrid();
  const target = grid[index];
  if (!inventoryCursor) {
    if (!target) return;
    const count = button === 'right' ? Math.ceil(target.count / 2) : target.count;
    inventoryCursor = { kind: target.kind, count };
    target.count -= count;
    if (!target.count) grid[index] = null;
    inventoryCursorOrigin = { craftingGridIndex: index };
  } else if (!target) {
    const moved = button === 'right' ? 1 : inventoryCursor.count;
    grid[index] = { kind: inventoryCursor.kind, count: moved };
    inventoryCursor.count -= moved;
    if (!inventoryCursor.count) {
      inventoryCursor = null;
      inventoryCursorOrigin = null;
    }
  } else if (target.kind === inventoryCursor.kind && target.count < STACK_SIZE) {
    const moved = Math.min(button === 'right' ? 1 : inventoryCursor.count, inventoryCursor.count, STACK_SIZE - target.count);
    target.count += moved;
    inventoryCursor.count -= moved;
    if (!inventoryCursor.count) {
      inventoryCursor = null;
      inventoryCursorOrigin = null;
    }
  } else if (button === 'left') {
    grid[index] = inventoryCursor;
    inventoryCursor = target;
    inventoryCursorOrigin = { craftingGridIndex: index };
  } else {
    return;
  }
  queueWorldSave();
  renderInventory();
}
function renderCraftingGrid() {
  const container = document.querySelector('#crafting-grid');
  container.replaceChildren();
  const gridSize = craftingGridSize();
  container.classList.toggle('expanded', gridSize === 3);
  getCraftingGrid().slice(0, gridSize * gridSize).forEach((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `inventory-slot crafting-input${item ? '' : ' empty-slot'}`;
    button.setAttribute('aria-label', item ? `Crafting input ${index + 1}: ${blockLabels[item.kind]} × ${item.count}` : `Empty crafting input ${index + 1}`);
    button.title = item ? `${blockLabels[item.kind]} × ${item.count}` : 'Empty crafting slot';
    if (item) {
      const icon = document.createElement('span');
      icon.className = `block-icon ${item.kind}-icon`;
      const count = document.createElement('span');
      count.className = 'slot-count';
      count.textContent = String(item.count);
      button.append(icon, count);
    }
    button.addEventListener('click', () => moveCraftingGrid(index, 'left'));
    button.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      moveCraftingGrid(index, 'right');
    });
    container.append(button);
  });
  const resultButton = document.querySelector('#craft-grid-result');
  const result = canCraftGridRecipe();
  resultButton.replaceChildren();
  resultButton.disabled = !result;
  resultButton.classList.toggle('empty-slot', !result);
  if (result) {
    resultButton.title = `${result.recipe.label} → ${blockLabels[result.recipe.output]} × ${result.recipe.count}`;
    resultButton.setAttribute('aria-label', resultButton.title);
    const icon = document.createElement('span');
    icon.className = `block-icon ${result.recipe.output}-icon`;
    const count = document.createElement('span');
    count.className = 'slot-count';
    count.textContent = String(result.recipe.count);
    resultButton.append(icon, count);
  } else {
    resultButton.title = 'No matching recipe';
    resultButton.setAttribute('aria-label', 'No crafting result');
  }
  resultButton.onclick = craftGridRecipe;
  document.querySelector('#craft-grid-label').textContent = result
    ? `${result.recipe.label} → ${blockLabels[result.recipe.output]}`
    : gridSize === 3 ? 'Arrange a 3 × 3 recipe pattern.' : 'Arrange a 2 × 2 recipe pattern.';
}
function renderStationPanel() {
  const panel = document.querySelector('#station-panel');
  const label = document.querySelector('#station-label');
  const actions = document.querySelector('#station-actions');
  panel.hidden = !activeStationKind;
  actions.replaceChildren();
  if (!activeStationKind) return;
  const isFurnace = activeStationKind === 'furnace';
  label.textContent = isFurnace ? 'SMELTING STATION' : '3 × 3 WORKBENCH';
  document.querySelector('#station-art').className = `station-art block-icon ${activeStationKind}-icon`;
  document.querySelector('#station-title').textContent = isFurnace ? 'Furnace' : 'Crafting Table';
  document.querySelector('#station-description').textContent = isFurnace
    ? 'Refine ore and sand using one piece of coal.'
    : 'Open the full 3 × 3 grid for advanced recipes.';
  if (activeStationKind === 'craftingTable') {
    const note = document.createElement('p');
    note.className = 'station-note';
    note.textContent = 'Choose a recipe from the book, arrange its pattern, then collect the result.';
    actions.append(note);
    return;
  }
  for (const recipe of smeltingRecipes) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'craft-recipe station-recipe';
    button.disabled = !canSmelt(recipe);
    button.setAttribute('aria-label', `${recipe.label}: 1 ${blockLabels[recipe.input]} and 1 Coal`);
    const output = document.createElement('span');
    output.className = 'craft-output';
    const icon = document.createElement('span');
    icon.className = `block-icon ${recipe.output}-icon`;
    output.append(icon);
    const details = document.createElement('span');
    details.className = 'craft-details';
    const title = document.createElement('strong');
    title.textContent = recipe.label;
    const ingredients = document.createElement('small');
    ingredients.textContent = `1 ${blockLabels[recipe.input]} + 1 Coal`;
    details.append(title, ingredients);
    button.append(output, details);
    button.addEventListener('click', () => smeltRecipe(recipe.id));
    actions.append(button);
  }
}
function renderCraftingRecipes() {
  const container = document.querySelector('#crafting-recipes');
  container.replaceChildren();
  for (const recipe of craftRecipes) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'craft-recipe';
    button.disabled = !canCraft(recipe);
    button.setAttribute('aria-label', `${recipe.label}: ${recipe.ingredients.map((item) => `${item.count} ${blockLabels[item.kind]}`).join(', ')}`);
    const output = document.createElement('span');
    output.className = 'craft-output';
    const icon = document.createElement('span');
    icon.className = `block-icon ${recipe.output}-icon`;
    const count = document.createElement('small');
    count.textContent = `×${recipe.count}`;
    output.append(icon, count);
    const details = document.createElement('span');
    details.className = 'craft-details';
    const title = document.createElement('strong');
    title.textContent = recipe.label;
    const ingredients = document.createElement('small');
    ingredients.textContent = recipe.ingredients.map((item) => `${item.count} ${blockLabels[item.kind]}`).join(' + ');
    details.append(title, ingredients);
    button.append(output, details);
    button.addEventListener('click', () => craftRecipe(recipe.id));
    container.append(button);
  }
}
function creativeBlockCategory(kind) {
  if (['coal', 'copper', 'iron', 'gold', 'diamond'].includes(kind)) return 'mineral';
  if (['craftingTable', 'furnace', 'bed'].includes(kind)) return 'utility';
  if (kind === 'water' || kind === 'lava') return 'fluid';
  if (['glassPane', 'door', 'trapdoor', 'fence', 'fenceGate'].includes(kind)) return 'detail';
  if (['grass', 'dirt', 'stone', 'gravel', 'sand', 'clay', 'snow', 'wood', 'pineWood', 'leaves', 'pineLeaves'].includes(kind)) return 'natural';
  return 'building';
}
function filterCreativeCatalog() {
  const search = document.querySelector('#creative-search').value.trim().toLowerCase();
  const category = document.querySelector('#creative-category').value;
  for (const button of document.querySelectorAll('.creative-block-card')) {
    const matchesText = button.dataset.blockName.includes(search);
    const matchesCategory = category === 'all' || button.dataset.blockCategory === category;
    button.hidden = !matchesText || !matchesCategory;
  }
}
function renderInventory() {
  const survival = activeWorld.mode === 'survival';
  document.querySelector('#inventory-kicker').textContent = activeStationKind
    ? `WORKSTATION · ${activeStationKind.toUpperCase()}`
    : survival ? 'SURVIVAL INVENTORY' : 'CREATIVE INVENTORY';
  document.querySelector('#inventory-title').textContent = activeStationKind === 'furnace'
    ? 'Furnace' : activeStationKind === 'craftingTable' ? 'Crafting Table' : survival ? 'Inventory' : 'Block Library';
  document.querySelector('#survival-inventory').hidden = !survival;
  document.querySelector('#creative-inventory').hidden = survival;
  const mainGrid = document.querySelector('#main-inventory-grid');
  const hotbarGrid = document.querySelector('#inventory-hotbar');
  mainGrid.replaceChildren();
  hotbarGrid.replaceChildren();
  renderCraftingGrid();
  renderStationPanel();
  if (survival) {
    for (let index = HOTBAR_SIZE; index < INVENTORY_SIZE; index += 1) renderInventorySlot(mainGrid, index);
    renderCraftingRecipes();
  } else {
    document.querySelector('#crafting-recipes').replaceChildren();
    const catalog = document.querySelector('#creative-catalog');
    catalog.replaceChildren();
    for (const kind of blockKinds) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'inventory-slot creative-block-card';
      button.dataset.itemGroup = itemMetadata(kind).group;
      button.dataset.blockCategory = creativeBlockCategory(kind);
      button.dataset.blockName = blockLabels[kind].toLowerCase();
      button.setAttribute('aria-label', `${blockLabels[kind]} · ${creativeBlockCategory(kind)} · add to selected hotbar slot`);
      button.title = blockLabels[kind];
      const icon = document.createElement('span');
      icon.className = `block-icon ${kind}-icon`;
      const label = document.createElement('small');
      label.textContent = blockLabels[kind];
      button.append(icon, label);
      button.addEventListener('click', () => {
        activeWorld.inventorySlots[selectedHotbarSlot] = { kind, count: 1 };
        inspectedInventoryIndex = selectedHotbarSlot;
        queueWorldSave();
        renderHotbar();
        renderInventory();
        document.querySelector('#inventory-message').textContent = `${blockLabels[kind]} added to hotbar slot ${selectedHotbarSlot + 1}.`;
      });
      catalog.append(button);
    }
    filterCreativeCatalog();
  }
  for (let index = 0; index < HOTBAR_SIZE; index += 1) renderInventorySlot(hotbarGrid, index, true);
  document.querySelector('#inventory-message').textContent = inventoryCursor
    ? `Carrying ${blockLabels[inventoryCursor.kind]} × ${inventoryCursor.count}. Choose a destination slot.`
    : survival ? 'Click a stack to pick it up, then choose a slot.' : `Choose a block for hotbar slot ${selectedHotbarSlot + 1}.`;
  renderItemInspector();
}
function moveInventoryStack(index, button = 'left') {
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
    const count = button === 'right' ? Math.ceil(target.count / 2) : target.count;
    inventoryCursor = { kind: target.kind, count };
    target.count -= count;
    if (!target.count) slots[index] = null;
    inventoryCursorOrigin = index;
  } else if (!target) {
    const moved = button === 'right' ? 1 : inventoryCursor.count;
    slots[index] = { kind: inventoryCursor.kind, count: moved };
    inventoryCursor.count -= moved;
    if (!inventoryCursor.count) {
      inventoryCursor = null;
      inventoryCursorOrigin = null;
    }
  } else if (target.kind === inventoryCursor.kind && target.count < STACK_SIZE) {
    const moved = Math.min(button === 'right' ? 1 : inventoryCursor.count, inventoryCursor.count, STACK_SIZE - target.count);
    target.count += moved;
    inventoryCursor.count -= moved;
    if (!inventoryCursor.count) {
      inventoryCursor = null;
      inventoryCursorOrigin = null;
    }
  } else if (button === 'left') {
    slots[index] = inventoryCursor;
    inventoryCursor = target;
    inventoryCursorOrigin = index;
  } else {
    return;
  }
  queueWorldSave();
  renderHotbar();
  renderInventory();
}
function returnInventoryCursor() {
  if (!inventoryCursor) return;
  const origin = inventoryCursorOrigin;
  const originSlot = Number.isInteger(origin)
    ? activeWorld.inventorySlots[origin]
    : origin && Number.isInteger(origin.craftingGridIndex) ? getCraftingGrid()[origin.craftingGridIndex] : null;
  const originGridIndex = origin && Number.isInteger(origin.craftingGridIndex) ? origin.craftingGridIndex : null;
  const destination = Number.isInteger(origin)
    ? { set: (slot) => { activeWorld.inventorySlots[origin] = slot; } }
    : originGridIndex !== null ? { set: (slot) => { getCraftingGrid()[originGridIndex] = slot; } } : null;
  if (!originSlot && destination) {
    destination.set(inventoryCursor);
  } else if (originSlot?.kind === inventoryCursor.kind && originSlot.count < STACK_SIZE) {
    const moved = Math.min(inventoryCursor.count, STACK_SIZE - originSlot.count);
    originSlot.count += moved;
    inventoryCursor.count -= moved;
    if (inventoryCursor.count && !insertInventoryStack(inventoryCursor)) {
      throw new Error('Could not return the held inventory stack to its original world.');
    }
  } else if (!insertInventoryStack(inventoryCursor)) {
    throw new Error('Could not return the held inventory stack to its original world.');
  }
  inventoryCursor = null;
  inventoryCursorOrigin = null;
  queueWorldSave();
}
function returnCraftingOverflow() {
  const grid = getCraftingGrid();
  for (let index = 4; index < grid.length; index += 1) {
    const item = grid[index];
    if (!item) continue;
    if (!hasInventoryCapacity(item.kind, item.count)) return false;
    if (!insertInventoryStack(item)) throw new Error(`Could not return ${item.kind} from the crafting grid.`);
    grid[index] = null;
  }
  return true;
}
function openInventory(stationKind = null) {
  if (!gameStarted) return;
  activeStationKind = stationKind;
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
  if (!returnCraftingOverflow()) {
    document.querySelector('#inventory-message').textContent = 'Make room in your inventory before closing the 3 × 3 grid.';
    return;
  }
  activeStationKind = null;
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
  queueWorldSave();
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
  const minY = Math.floor(feetY) - 1;
  const maxY = Math.floor(feetY + PLAYER_HEIGHT - 0.04);
  const minZ = Math.floor(z - PLAYER_RADIUS);
  const maxZ = Math.floor(z + PLAYER_RADIUS);
  for (let bx = minX; bx <= maxX; bx += 1) {
    for (let by = minY; by <= maxY; by += 1) {
      for (let bz = minZ; bz <= maxZ; bz += 1) {
        const boxes = collisionBoxes(getBlock(bx, by, bz));
        for (const box of boxes) {
          if (x + PLAYER_RADIUS <= bx + box[0] || x - PLAYER_RADIUS >= bx + box[3] ||
            z + PLAYER_RADIUS <= bz + box[2] || z - PLAYER_RADIUS >= bz + box[5] ||
            feetY + PLAYER_HEIGHT <= by + box[1] || feetY >= by + box[4]) continue;
          return true;
        }
      }
    }
  }
  return false;
}
function playerOverlapsFluid(kind) {
  const x = Math.floor(player.x);
  const z = Math.floor(player.z);
  const firstY = Math.floor(player.y);
  const lastY = Math.floor(player.y + PLAYER_HEIGHT);
  for (let y = firstY; y <= lastY; y += 1) {
    const key = keyOf(x, y, z);
    if (getBlock(x, y, z) !== kind) continue;
    if (player.y < y + fluidSurfaceHeight(key) && player.y + PLAYER_HEIGHT > y) return true;
  }
  return false;
}
function restorePlayerPosition(world) {
  const saved = world.playerPosition;
  const radius = world.radius ?? WORLD_RADIUS;
  const spawn = {
    x: THREE.MathUtils.clamp(world.spawn.x, -radius + 0.5, radius - 0.5),
    y: findSpawnHeight(world),
    z: THREE.MathUtils.clamp(world.spawn.z, -radius + 0.5, radius - 0.5),
    yaw: Math.PI * 0.72,
    pitch: -0.12
  };
  const position = saved
    ? { ...saved, x: THREE.MathUtils.clamp(saved.x, -radius + 0.5, radius - 0.5), z: THREE.MathUtils.clamp(saved.z, -radius + 0.5, radius - 0.5) }
    : spawn;
  const safe = position.y >= 0 && position.y <= 66 && !collidesAt(position.x, position.y, position.z);
  Object.assign(player, safe ? position : spawn, { vy: 0, grounded: false });
}
restorePlayerPosition(activeWorld);
function landingSurface(x, z, fromY, toY) {
  const minX = Math.floor(x - PLAYER_RADIUS);
  const maxX = Math.floor(x + PLAYER_RADIUS);
  const minZ = Math.floor(z - PLAYER_RADIUS);
  const maxZ = Math.floor(z + PLAYER_RADIUS);
  const startY = Math.floor(fromY - 0.001);
  const endY = Math.floor(toY - 0.001) - 1;
  let surface = null;
  for (let by = startY; by >= endY; by -= 1) {
    for (let bx = minX; bx <= maxX; bx += 1) {
      for (let bz = minZ; bz <= maxZ; bz += 1) {
        for (const box of collisionBoxes(getBlock(bx, by, bz))) {
          const top = by + box[4];
          if (x + PLAYER_RADIUS <= bx + box[0] || x - PLAYER_RADIUS >= bx + box[3] ||
            z + PLAYER_RADIUS <= bz + box[2] || z - PLAYER_RADIUS >= bz + box[5] ||
            top > fromY + 0.001 || top < toY - 0.001) continue;
          surface = surface === null ? top : Math.max(surface, top);
        }
      }
    }
  }
  return surface;
}
function movePlayer(delta) {
  const inWater = playerOverlapsFluid('water');
  const inLava = playerOverlapsFluid('lava');
  const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
  const strafe = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
  const moving = Math.hypot(forward, strafe);
  if (moving) {
    const speed = ((keys.has('ShiftLeft') || keys.has('ShiftRight')) ? 7.2 : 4.65) * (inWater ? 0.55 : 1);
    const f = forward / moving * speed * delta;
    const s = strafe / moving * speed * delta;
    const dx = -Math.sin(player.yaw) * f + Math.cos(player.yaw) * s;
    const dz = -Math.cos(player.yaw) * f - Math.sin(player.yaw) * s;
    if (!collidesAt(player.x + dx, player.y, player.z)) player.x += dx;
    if (!collidesAt(player.x, player.y, player.z + dz)) player.z += dz;
  }
  if (creativeFlying && activeWorld.mode === 'creative') {
    player.vy = (keys.has('Space') ? 8 : 0) -
      (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 8 : 0);
    const nextY = player.y + player.vy * delta;
    if (!collidesAt(player.x, nextY, player.z)) player.y = nextY;
    else player.vy = 0;
    player.grounded = false;
    return;
  }
  if (inWater) {
    if (keys.has('Space')) player.vy = Math.min(5.5, player.vy + 22 * delta);
    else player.vy -= 2.5 * delta;
  } else {
    player.vy -= 22 * delta;
  }
  if (inLava) {
    fluidDamageTimer += delta;
    if (fluidDamageTimer >= 1) {
      fluidDamageTimer = 0;
      damagePlayer(4);
    }
  } else {
    fluidDamageTimer = 0;
  }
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
  targetWorldMeshes.length = 0;
  const playerChunkX = Math.floor(player.x / CHUNK_SIZE);
  const playerChunkZ = Math.floor(player.z / CHUNK_SIZE);
  for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
    for (let offsetZ = -1; offsetZ <= 1; offsetZ += 1) {
      const meshes = chunkMeshes.get(`${playerChunkX + offsetX},${playerChunkZ + offsetZ}`);
      if (meshes) targetWorldMeshes.push(...meshes);
    }
  }
  const hits = raycaster.intersectObjects(targetWorldMeshes, false);
  const hit = hits.find((candidate) => {
    const point = candidate.point.clone().addScaledVector(candidate.face.normal, -0.01);
    const kind = getBlock(Math.floor(point.x), Math.floor(point.y), Math.floor(point.z));
    return kind && !isFluidBlock(kind);
  });
  const mobHits = raycaster.intersectObjects(mobs.map((mob) => mob.group), true);
  const mobHit = mobHits.find((hit) => hit.object.userData.mob);
  if (mobHit && (!hit || mobHit.distance < hit.distance)) {
    targetMob = mobHit.object.userData.mob;
    targetHit = null;
    outline.visible = false;
    targetName.textContent = `${targetMob.type.toUpperCase()} · ${Math.max(0, targetMob.health)} HP`;
    return;
  }
  targetMob = null;
  if (!hit) {
    targetHit = null;
    outline.visible = false;
    targetName.textContent = `EXPLORE · ${Math.min(activeWorld.discoveries.length, DISCOVERY_TOTAL)}/${DISCOVERY_TOTAL} DISCOVERIES`;
    return;
  }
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
const doorTopKinds = new Set(['doorTop', 'doorTopOpen']);
const doorBottomKinds = new Set(['door', 'doorOpen']);
function toggleDoor(x, y, z, kind) {
  const baseY = doorTopKinds.has(kind) ? y - 1 : y;
  const bottom = getBlock(x, baseY, z);
  const top = getBlock(x, baseY + 1, z);
  const opening = bottom === 'door' || top === 'doorTop';
  const changes = [];
  if (doorBottomKinds.has(bottom)) changes.push({ x, y: baseY, z, kind: opening ? 'doorOpen' : 'door' });
  if (doorTopKinds.has(top)) changes.push({ x, y: baseY + 1, z, kind: opening ? 'doorTopOpen' : 'doorTop' });
  setBlocks(changes);
  notify(opening ? 'Door opened' : 'Door closed');
}
function toggleBlock(x, y, z, kind) {
  const toggles = { trapdoor: 'trapdoorOpen', trapdoorOpen: 'trapdoor', fenceGate: 'fenceGateOpen', fenceGateOpen: 'fenceGate' };
  const next = toggles[kind];
  if (!next) return false;
  setBlock(x, y, z, next);
  notify(kind === 'trapdoor' || kind === 'fenceGate' ? 'Opened' : 'Closed');
  return true;
}
function intersectsPlayerWithBlock(x, y, z, kind) {
  return collisionBoxes(kind).some((box) =>
    x + box[3] > player.x - PLAYER_RADIUS && x + box[0] < player.x + PLAYER_RADIUS &&
    z + box[5] > player.z - PLAYER_RADIUS && z + box[2] < player.z + PLAYER_RADIUS &&
    y + box[4] > player.y && y + box[1] < player.y + PLAYER_HEIGHT
  );
}
function alterTarget(place) {
  if (!locked) return;
  if (!place && targetMob) {
    damageMob(targetMob);
    return;
  }
  if (place && targetHit && (doorBottomKinds.has(targetHit.kind) || doorTopKinds.has(targetHit.kind))) {
    toggleDoor(targetHit.x, targetHit.y, targetHit.z, targetHit.kind);
    return;
  }
  if (place && targetHit && toggleBlock(targetHit.x, targetHit.y, targetHit.z, targetHit.kind)) return;
  if (place && targetHit?.kind === 'bed') {
    if (!isNight) {
      notify('You can only sleep at night');
      return;
    }
    activeWorld.spawn = { x: targetHit.x + 0.5, z: targetHit.z + 0.5 };
    setWorldTime(0.28);
    queueWorldSave();
    updateSurvivalHud();
    notify('Spawn set. Good morning!');
    return;
  }
  if (place && targetHit && (targetHit.kind === 'craftingTable' || targetHit.kind === 'furnace')) {
    openInventory(targetHit.kind);
    return;
  }
  if (place && eatSelectedFood()) return;
  if (!targetHit) return;
  if (!place) {
    if (isFluidBlock(targetHit.kind)) {
      notify('Water and lava cannot be mined. Block their flow with a solid block.');
      return;
    }
    const requiredTier = requiredMiningTier[targetHit.kind] ?? 0;
    if (activeWorld.mode === 'survival' && requiredTier > miningTier()) {
      notify(requiredTier === 1 ? 'Craft a wooden pickaxe to mine stone' : `A tier ${requiredTier} pickaxe is required`);
      return;
    }
    if (activeWorld.mode === 'survival' && targetHit.kind === 'bedrock') {
      notify('Bedrock cannot be mined in survival');
      return;
    }
    const drops = {
      grass: 'dirt', dirt: 'dirt', stone: 'cobble', cobble: 'cobble', gravel: 'gravel',
      sand: 'sand', clay: 'clay', snow: 'snow', wood: 'wood', planks: 'planks',
      pineWood: 'pineWood', coal: 'coal', copper: 'copper', iron: 'iron', gold: 'gold', diamond: 'diamond',
      brick: 'brick', leaves: null, pineLeaves: null, glass: null, obsidian: 'obsidian', bedrock: null,
      water: null, lava: null, craftingTable: 'craftingTable', furnace: 'furnace', bed: 'bed', torch: 'torch',
      door: 'door', doorTop: 'door', doorOpen: 'door', doorTopOpen: 'door',
      trapdoor: 'trapdoor', trapdoorOpen: 'trapdoor', glassPane: 'glassPane', fence: 'fence',
      fenceGate: 'fenceGate', fenceGateOpen: 'fenceGate', stairs: 'stairs', slab: 'slab'
    };
    let drop = drops[targetHit.kind];
    if (!drop && activeWorld.mode === 'survival' &&
      (targetHit.kind === 'leaves' || targetHit.kind === 'pineLeaves') &&
      ['forest', 'jungle'].includes(biomeAt(targetHit.x, targetHit.z, activeWorld.seed).id) &&
      Math.random() < 0.18) {
      drop = 'berries';
    }
    if (activeWorld.mode === 'survival' && drop && !hasInventorySpace(drop)) {
      notify('Inventory is full');
      return;
    }
    if (doorBottomKinds.has(targetHit.kind) || doorTopKinds.has(targetHit.kind)) {
      const baseY = doorTopKinds.has(targetHit.kind) ? targetHit.y - 1 : targetHit.y;
      setBlocks([
        { x: targetHit.x, y: baseY, z: targetHit.z, kind: null },
        { x: targetHit.x, y: baseY + 1, z: targetHit.z, kind: null }
      ]);
    } else {
      setBlock(targetHit.x, targetHit.y, targetHit.z, null);
    }
    playGameSound('break');
    const equipped = activeWorld.inventorySlots[selectedHotbarSlot]?.kind;
    if (pickaxeTier[equipped]) damageTool(equipped);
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
    if (y < 0 || y > 64) {
      notify('Build height is limited to 0–64');
      return;
    }
    if (getBlock(x, y, z)) return;
    if (blockKind === 'door' && (y >= 64 || getBlock(x, y + 1, z))) {
      notify('There is no room above for a door');
      return;
    }
    if (blockKind === 'torch' && !getBlock(x, y - 1, z)) {
      notify('Torches need a solid block beneath them');
      return;
    }
    const placedBlocks = blockKind === 'door' ? [blockKind, 'doorTop'] : [blockKind];
    if (placedBlocks.some((kind, index) => intersectsPlayerWithBlock(x, y + index, z, kind))) {
      notify('There is no room there');
      return;
    }
    if (!useSelectedBlock()) return;
    if (blockKind === 'door') setBlocks([{ x, y, z, kind: 'door' }, { x, y: y + 1, z, kind: 'doorTop' }]);
    else setBlock(x, y, z, blockKind);
    playGameSound('place');
    notify(`${blockLabels[blockKind]} placed`);
  }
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
document.querySelector('#multiplayer-button').addEventListener('click', () => {
  updateLanReconnectButton();
  showMenu('multiplayer');
});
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
  const difficulty = document.querySelector('#world-difficulty-input').value;
  const radius = Number(document.querySelector('#world-size-input').value);
  const status = document.querySelector('#world-settings-message');
  if (!name || !Number.isSafeInteger(seed) || !['creative', 'survival'].includes(mode) ||
    !['peaceful', 'normal', 'hard'].includes(difficulty) || !WORLD_RADII.includes(radius)) {
    status.textContent = 'Enter a valid world name, whole-number seed, size, mode, and difficulty.';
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
    Object.assign(world, { name, seed, mode, difficulty, radius });
  } else {
    world = {
      id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      name,
      seed,
      mode,
      difficulty,
      radius,
      timeOfDay: 0.28,
      health: 20,
      hunger: 20,
      experience: 0,
      toolDurability: {},
      edits: {},
      fluidLevels: {},
      inventorySlots: initialInventory(mode),
      craftingGrid: emptyCraftingGrid(),
      discoveries: [],
      spawn: { x: 0.5, z: 0.5 },
      playerPosition: null
    };
    worlds.push(world);
    selectedWorldId = world.id;
  }
  if (world.id === activeWorld.id) activateWorld(world);
  saveWorlds();
  queueDiskSave(world);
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
document.querySelector('#export-world-button').addEventListener('click', () => {
  const world = worlds.find((item) => item.id === selectedWorldId);
  if (!world) {
    document.querySelector('#world-message').textContent = 'Select a world before exporting it.';
    return;
  }
  try {
    exportWorldBackup(world);
    document.querySelector('#world-message').textContent = `Exported "${world.name}".`;
  } catch (error) {
    document.querySelector('#world-message').textContent = `Could not export world: ${error.message}`;
  }
});
document.querySelector('#import-world-button').addEventListener('click', () => {
  document.querySelector('#import-world-file').click();
});
document.querySelector('#import-world-file').addEventListener('change', async (event) => {
  const input = event.currentTarget;
  const [file] = input.files ?? [];
  input.value = '';
  if (!file) return;
  try {
    await importWorldBackup(file);
  } catch (error) {
    document.querySelector('#world-message').textContent = `Could not import backup: ${error.message}`;
  }
});
document.querySelector('#cancel-delete-world').addEventListener('click', () => document.querySelector('#delete-world-dialog').close());
document.querySelector('#confirm-delete-world').addEventListener('click', () => {
  if (worlds.length <= 1) return;
  const deletedId = selectedWorldId;
  worlds = worlds.filter((world) => world.id !== deletedId);
  queueDiskDelete(deletedId);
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
  if (!worldGenerated || selected.id !== activeWorld.id) activateWorld(selected);
  if (!gameStarted && mobs.length === 0) resetMobs();
  gameStarted = true;
  if (activeWorld.mode === 'survival' && activeWorld.health <= 0) showDeathScreen();
  else enterWorld();
});
document.querySelector('#resume-button').addEventListener('click', enterWorld);
document.querySelector('#respawn-button').addEventListener('click', respawnFromDeath);
document.querySelector('#death-title-button').addEventListener('click', () => {
  void disconnectLanRoom();
  gameStarted = false;
  playerDead = false;
  document.querySelector('#death-screen').hidden = true;
  if (locked) document.exitPointerLock();
  showMenu('main');
});
document.querySelector('#open-inventory-button').addEventListener('click', openInventory);
document.querySelector('#inventory-close-button').addEventListener('click', closeInventory);
document.querySelector('#set-spawn-button').addEventListener('click', () => {
  activeWorld.spawn = {
    x: THREE.MathUtils.clamp(Math.floor(player.x) + 0.5, -(activeWorld.radius ?? WORLD_RADIUS) + 0.5, (activeWorld.radius ?? WORLD_RADIUS) - 0.5),
    z: THREE.MathUtils.clamp(Math.floor(player.z) + 0.5, -(activeWorld.radius ?? WORLD_RADIUS) + 0.5, (activeWorld.radius ?? WORLD_RADIUS) - 0.5)
  };
  queueWorldSave();
  document.querySelector('#pause-message').textContent = 'World spawn updated.';
});
document.querySelector('#title-button').addEventListener('click', () => {
  void disconnectLanRoom();
  saveWorlds();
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
document.querySelector('#host-lan-button').addEventListener('click', hostLanWorld);
document.querySelector('#join-lan-button').addEventListener('click', joinLanWorld);
document.querySelector('#reconnect-lan-button').addEventListener('click', reconnectLanSession);
document.querySelector('#find-lan-address-button').addEventListener('click', findLanAddress);
document.querySelector('#enter-lan-button').addEventListener('click', enterLanWorld);
document.querySelector('#disconnect-lan-button').addEventListener('click', () => disconnectLanRoom());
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
  camera.far = Math.max(220, renderDistance + 48);
  camera.updateProjectionMatrix();
  document.querySelector('#render-distance-value').value = `${renderDistance} blocks`;
  localStorage.setItem('wildblock.renderDistance', String(renderDistance));
});
dayLengthSlider.addEventListener('input', () => {
  dayLength = Number(dayLengthSlider.value);
  document.querySelector('#day-length-value').value = `${Math.round(dayLength / 60)} min`;
  localStorage.setItem('wildblock.dayLength', String(dayLength));
  updateDayLabel();
});
document.querySelector('#set-morning-button').addEventListener('click', () => setWorldTime(0.28));
document.querySelector('#set-night-button').addEventListener('click', () => setWorldTime(0.78));
document.querySelector('#creative-search').addEventListener('input', filterCreativeCatalog);
document.querySelector('#creative-category').addEventListener('change', filterCreativeCatalog);
invertMouseToggle.addEventListener('change', () => {
  invertMouseY = invertMouseToggle.checked;
  localStorage.setItem('wildblock.invertMouseY', String(invertMouseY));
});
ambientSoundToggle.addEventListener('change', async () => {
  try {
    await setAudioEnabled(ambientSoundToggle.checked);
  } catch (error) {
    ambientSoundToggle.checked = false;
    ambientSoundEnabled = false;
    localStorage.setItem('wildblock.ambientSound', 'false');
    notify(`Sound could not start: ${error.message}`);
  }
});
document.querySelector('#pause-button').addEventListener('click', () => {
  if (locked) document.exitPointerLock();
  else if (gameStarted) enterWorld();
  else showMenu('main');
});
renderer.domElement.addEventListener('click', () => {
  if (ambientSoundEnabled && audioContext?.state !== 'running') {
    void setAudioEnabled(true).catch((error) => notify(`Sound could not start: ${error.message}`));
  }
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
    if (gameStarted) queueWorldSave();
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
  if (event.code === 'Space' && !event.repeat && activeWorld.mode === 'creative') {
    const now = performance.now();
    if (now - lastSpaceTapAt < 320) {
      creativeFlying = !creativeFlying;
      player.vy = 0;
      lastSpaceTapAt = 0;
      notify(creativeFlying ? 'Creative flight enabled' : 'Creative flight disabled');
    } else {
      lastSpaceTapAt = now;
    }
  }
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
  if (!locked || event.target.closest?.('.hotbar')) return;
  if (event.button === 0) {
    event.preventDefault();
    updateCamera();
    updateTarget();
    alterTarget(false);
  }
  if (event.button === 2) {
    event.preventDefault();
    updateCamera();
    updateTarget();
    alterTarget(true);
  }
});
document.addEventListener('contextmenu', (event) => event.preventDefault());
renderWorldList();
renderHotbar();
updateWorldHud();
updateLanReconnectButton();
void loadDiskWorlds();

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
    updateFluidFlow(delta);
    updateCamera();
    updateTorchLighting(delta);
    targetRefreshTimer += delta;
    if (targetRefreshTimer >= 0.05) {
      targetRefreshTimer %= 0.05;
      updateTarget();
    }
    updateExploration();
  } else {
    physicsAccumulator = 0;
  }
  updateAmbientSound(delta);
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
