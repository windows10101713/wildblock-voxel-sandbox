import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const mcServer = require('flying-squid');

const options = {
  motd: process.env.MC_MOTD ?? 'Wildblock Server',
  port: Number.parseInt(process.env.MC_PORT ?? '25565', 10),
  'max-players': Number.parseInt(process.env.MC_MAX_PLAYERS ?? '20', 10),
  'online-mode': process.env.MC_ONLINE_MODE === 'true',
  logging: true,
  gameMode: 0,
  difficulty: 1,
  worldFolder: 'world',
  generation: {
    name: 'diamond_square',
    options: { worldHeight: 80 }
  },
  kickTimeout: 10000,
  plugins: {},
  modpe: false,
  'view-distance': 8,
  'player-list-text': {
    header: { text: 'Wildblock' },
    footer: { text: 'Welcome' }
  },
  'everybody-op': process.env.MC_EVERYBODY_OP === 'true',
  'max-entities': 100,
  version: process.env.MC_VERSION ?? '1.21.4'
};

mcServer.createMCServer(options);
