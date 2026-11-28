// DEEPDELVE's hand-in program (Node 22, standard library only).
//
// It copies the playable game and its screenshots into the output directory and
// writes dossier.json there with make.fun's own library, which is exactly what
// the scorer rebuilds and compares byte for byte. Locally:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps, passed so this program fails in the same places it would.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyInto(name: string): number {
  const source = join(repoRoot, name);
  if (!existsSync(source)) {
    throw new Error(`missing ${name}/ in the repository at ${repoRoot}`);
  }
  const destination = join(outputDir, name);
  mkdirSync(destination, { recursive: true });
  cpSync(source, destination, { recursive: true });
  return countFiles(destination);
}

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    total += entry.isDirectory() ? countFiles(path) : 1;
  }
  return total;
}

mkdirSync(outputDir, { recursive: true });

const gameFiles = copyInto('game');
const shots = copyInto('screenshots');

const indexBytes = statSync(join(outputDir, 'game', 'index.html')).size;
const dossier = buildDossier(outputDir, CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(`DEEPDELVE: ${gameFiles} game files, ${shots} screenshots, index.html ${indexBytes} bytes`);
console.log(`DEEPDELVE: wrote ${join(outputDir, 'dossier.json')} (${dossier.byteLength} bytes)`);
