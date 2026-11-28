// Dinner on Wheels — hand-in program for turkey-run-game-01 (Node 22, standard library only).
//
// The game itself lives in game/ as plain static files (game/index.html and its ES modules);
// it runs offline in a desktop browser and makes no network requests. This program hands the
// entry in: it copies game/ and screenshots/ from beside this file into the output directory
// and writes dossier.json there, built with the vendored make.fun library (vendor/, unmodified).
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Run it twice and the output bytes are identical: the copy is a plain file copy and the
// dossier is derived only from the copied files.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this competition: at most 4 screenshots of at most 256 KiB each,
// at most 993 files and 48 MiB in game/, and no game/ path over 1000 bytes.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

// Read the dossier back and report what was handed in: the game file count and
// the screenshot list, so a run's output can be verified at a glance (and a
// second run must report the same numbers — the hand-in is deterministic).
const dossier = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8'));
const gameFiles = readdirSync(join(out, 'game'), { recursive: true }).length;
const shots = existsSync(join(out, 'screenshots')) ? readdirSync(join(out, 'screenshots')).sort() : [];
console.log(`dinner-on-wheels: ${gameFiles} game files, screenshots: ${shots.join(', ') || 'none'}, dossier ${JSON.stringify(dossier).length} bytes`);
