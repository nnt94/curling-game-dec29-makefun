// KITEFALL CURLING v2 — hand-in program (Node 22, standard library only).
// v2 adds the house-zoom inset, numbered counting stones and spin indicator.
// Copies this repo's game/ and screenshots/ into the output directory
// (MAKEFUN_OUTPUT_DIR outside the grader, /output inside it) and writes
// dossier.json there with the vendored make.fun library, unchanged.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: at most 4 screenshots of 256 KiB, game/ at most 993
// entries and 48 MiB, no path under game/ over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryIntoOutput(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shots = join(repoRoot, 'screenshots');
  if (existsSync(shots)) cpSync(shots, join(outputDir, 'screenshots'), { recursive: true });
}

// Fail loudly before copying if the hand-in is incomplete: the judge needs
// the playable game plus 3-4 screenshots, and a missing piece scores zero.
function checkHandInComplete(): void {
  const index = join(repoRoot, 'game', 'index.html');
  if (!existsSync(index)) throw new Error('game/index.html is missing');
  const shots = existsSync(join(repoRoot, 'screenshots'))
    ? readdirSync(join(repoRoot, 'screenshots')).filter((f) => /\.(png|jpe?g)$/i.test(f))
    : [];
  if (shots.length < 3 || shots.length > 4)
    throw new Error(`screenshots/ must hold 3 or 4 images, found ${shots.length}`);
  console.log(`hand-in: game/index.html + ${shots.length} screenshots (${shots.sort().join(', ')})`);
}

function writeDossier(): void {
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
    console.log('dossier.json written to', outputDir);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error('main.ts: no dossier.json written:', err.message);
    process.exitCode = 1;
  }
}

checkHandInComplete();
copyEntryIntoOutput();
writeDossier();
