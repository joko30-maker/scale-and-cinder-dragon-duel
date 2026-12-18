// main.ts — hand-in for Scale & Cinder: copies game/ and screenshots/ to the
// output directory and writes the dossier the judge reads, using the kit's
// own buildDossier so the gate can rebuild it byte for byte.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(here, caps);
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`Scale & Cinder handed in: game/, screenshots/, dossier.json (${dossier.length} bytes) -> ${outDir}`);
