import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const Registry = require('prismarine-registry');
const ChunkFactory = require('prismarine-chunk');
const { Vec3 } = require('vec3');

export const VERSION = '1.8.8';
export const SEA_LEVEL = 62;
export const WORLD_HEIGHT = 256;
export const SECTION_MASK = 0xffff;

const BLOCK = { air: 0, stone: 1, grass: 2, dirt: 3, bedrock: 7, water: 9, sand: 12, gravel: 13, log: 17, leaves: 18 };

function hash(x, y, z, seed) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647) + Math.imul(seed, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

function noise2(x, z, seed) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = smooth(x - ix);
  const fz = smooth(z - iz);
  return lerp(
    lerp(hash(ix, 0, iz, seed), hash(ix + 1, 0, iz, seed), fx),
    lerp(hash(ix, 0, iz + 1, seed), hash(ix + 1, 0, iz + 1, seed), fx),
    fz
  );
}
function noise3(x, y, z, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const fz = smooth(z - iz);
  const layer = (dy) => lerp(
    lerp(hash(ix, iy + dy, iz, seed), hash(ix + 1, iy + dy, iz, seed), fx),
    lerp(hash(ix, iy + dy, iz + 1, seed), hash(ix + 1, iy + dy, iz + 1, seed), fx),
    fz
  );
  return lerp(layer(0), layer(1), fy);
}
function fbm2(x, z, seed) {
  let sum = 0;
  let amp = 1;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < 4; i += 1) {
    sum += noise2(x * freq, z * freq, seed + i * 17) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

export function terrainHeight(x, z, seed) {
  const continental = fbm2(x / 160, z / 160, seed);
  const hills = fbm2(x / 48, z / 48, seed + 101);
  return Math.floor(SEA_LEVEL - 6 + continental * 22 + Math.pow(hills, 2) * 18);
}

export class World {
  constructor({ folder, seed }) {
    this.folder = folder;
    this.registry = Registry(VERSION);
    this.Chunk = ChunkFactory(this.registry);
    this.chunks = new Map();
    this.edits = new Map();
    this.dirty = false;
    this.editsFile = path.join(folder, 'edits.json');
    fs.mkdirSync(folder, { recursive: true });
    if (fs.existsSync(this.editsFile)) {
      const saved = JSON.parse(fs.readFileSync(this.editsFile, 'utf8'));
      this.seed = Number.isInteger(saved.seed) ? saved.seed : seed;
      for (const [key, value] of Object.entries(saved.edits ?? {})) this.edits.set(key, value);
    } else this.seed = seed;
  }

  save() {
    if (!this.dirty) return;
    fs.writeFileSync(this.editsFile, JSON.stringify({ seed: this.seed, edits: Object.fromEntries(this.edits) }));
    this.dirty = false;
  }

  chunk(cx, cz) {
    const key = `${cx},${cz}`;
    let chunk = this.chunks.get(key);
    if (!chunk) {
      chunk = this.generate(cx, cz);
      this.chunks.set(key, chunk);
    }
    return chunk;
  }

  generate(cx, cz) {
    const chunk = new this.Chunk();
    const heights = [];
    const cursor = new Vec3(0, 0, 0);
    for (let lx = 0; lx < 16; lx += 1) {
      for (let lz = 0; lz < 16; lz += 1) {
        const wx = cx * 16 + lx;
        const wz = cz * 16 + lz;
        const height = terrainHeight(wx, wz, this.seed);
        heights.push(height);
        const beach = height <= SEA_LEVEL + 1;
        for (let y = 0; y < WORLD_HEIGHT; y += 1) {
          let id = BLOCK.air;
          if (y === 0) id = BLOCK.bedrock;
          else if (y <= height) {
            const cave = y > 4 && y < height - 3 && noise3(wx / 14, y / 9, wz / 14, this.seed + 7) > 0.7;
            if (cave) id = BLOCK.air;
            else if (y === height) id = beach ? BLOCK.sand : BLOCK.grass;
            else if (y >= height - 3) id = beach ? BLOCK.sand : BLOCK.dirt;
            else id = hash(wx, y, wz, this.seed + 3) > 0.985 && y < 40 ? BLOCK.gravel : BLOCK.stone;
          } else if (y <= SEA_LEVEL) id = BLOCK.water;
          cursor.x = lx;
          cursor.y = y;
          cursor.z = lz;
          if (id) chunk.setBlockType(cursor, id);
          chunk.setSkyLight(cursor, y > height ? 15 : 0);
        }
        cursor.x = lx;
        cursor.y = 0;
        cursor.z = lz;
        chunk.setBiome(cursor, 1);
      }
    }
    this.plantTrees(chunk, cx, cz, heights);
    const prefix = `${cx},${cz},`;
    for (const [key, value] of this.edits) {
      if (!key.startsWith(prefix)) continue;
      const [, , lx, y, lz] = key.split(',').map(Number);
      this.writeBlock(chunk, lx, y, lz, value);
    }
    return chunk;
  }

  plantTrees(chunk, cx, cz, heights) {
    for (let lx = 2; lx < 14; lx += 1) {
      for (let lz = 2; lz < 14; lz += 1) {
        const wx = cx * 16 + lx;
        const wz = cz * 16 + lz;
        const height = heights[lx * 16 + lz];
        if (height <= SEA_LEVEL + 1 || hash(wx, 0, wz, this.seed + 55) < 0.985) continue;
        if (noise2(wx / 60, wz / 60, this.seed + 9) < 0.42) continue;
        const trunk = 4 + Math.floor(hash(wx, 1, wz, this.seed) * 3);
        for (let y = 1; y <= trunk; y += 1) chunk.setBlockType(new Vec3(lx, height + y, lz), BLOCK.log);
        for (let dy = trunk - 2; dy <= trunk + 1; dy += 1) {
          const radius = dy > trunk - 1 ? 1 : 2;
          for (let dx = -radius; dx <= radius; dx += 1) {
            for (let dz = -radius; dz <= radius; dz += 1) {
              if (Math.abs(dx) === radius && Math.abs(dz) === radius && (radius === 2 || dy > trunk)) continue;
              const pos = new Vec3(lx + dx, height + dy, lz + dz);
              if (chunk.getBlockType(pos) === BLOCK.air) chunk.setBlockType(pos, BLOCK.leaves);
            }
          }
        }
      }
    }
  }

  writeBlock(chunk, lx, y, lz, stateId) {
    const pos = new Vec3(lx, y, lz);
    chunk.setBlockType(pos, stateId >> 4);
    chunk.setBlockData(pos, stateId & 15);
  }

  getBlockState(x, y, z) {
    if (y < 0 || y >= WORLD_HEIGHT) return 0;
    const chunk = this.chunk(x >> 4, z >> 4);
    const pos = new Vec3(x & 15, y, z & 15);
    return (chunk.getBlockType(pos) << 4) | chunk.getBlockData(pos);
  }

  setBlockState(x, y, z, stateId) {
    if (y < 0 || y >= WORLD_HEIGHT) return false;
    const cx = x >> 4;
    const cz = z >> 4;
    this.writeBlock(this.chunk(cx, cz), x & 15, y, z & 15, stateId);
    this.edits.set(`${cx},${cz},${x & 15},${y},${z & 15}`, stateId);
    this.dirty = true;
    return true;
  }

  chunkPacket(cx, cz) {
    const chunk = this.chunk(cx, cz);
    return { x: cx, z: cz, groundUp: true, bitMap: SECTION_MASK, chunkData: chunk.dump(SECTION_MASK, true) };
  }

  surfaceY(x, z) {
    for (let y = WORLD_HEIGHT - 1; y > 0; y -= 1) {
      const id = this.getBlockState(x, y, z) >> 4;
      if (id && id !== BLOCK.leaves && id !== BLOCK.water) return y + 1;
    }
    return SEA_LEVEL + 1;
  }
}
