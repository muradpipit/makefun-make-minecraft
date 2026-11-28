// DEEPDELVE's hand-in program (Node 22+, standard library only).
//
// It publishes what the game is: the playable files under game/ and the four
// screenshots, then a dossier.json built with the kit's library, which is the
// file make.fun's scorer rebuilds and compares byte for byte.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's limits, so this program fails where the gate would.
const LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyFolder(name) {
  const from = join(here, name);
  if (!existsSync(from)) throw new Error(`DEEPDELVE needs ${name}/ at ${here}`);
  const to = join(destination, name);
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
  return tally(to);
}

function tally(dir) {
  let count = 0;
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    count += item.isDirectory() ? tally(join(dir, item.name)) : 1;
  }
  return count;
}

mkdirSync(destination, { recursive: true });

const gameFiles = copyFolder('game');
const shotFiles = copyFolder('screenshots');

const indexBytes = statSync(join(destination, 'game', 'index.html')).size;
const dossier = buildDossier(destination, LIMITS);
writeFileSync(join(destination, 'dossier.json'), dossier);

console.log(`DEEPDELVE: game ${gameFiles} files, screenshots ${shotFiles}, index.html ${indexBytes} bytes`);
console.log(`DEEPDELVE: dossier ${dossier.byteLength} bytes at ${join(destination, 'dossier.json')}`);
