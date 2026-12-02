// Zeronom's Garden — entrypoint: copies game/ and screenshots/ into the
// output directory and writes dossier.json via the kit's buildDossier.
// Node 22, standard library only. Deterministic: same input, same bytes.
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(src: string, dest: string, skipHidden = false): number {
  mkdirSync(dest, { recursive: true });
  let count = 0;
  const entries = readdirSync(src).sort();
  for (const name of entries) {
    if (skipHidden && name.startsWith('.')) continue;
    const from = join(src, name);
    const to = join(dest, name);
    const st = statSync(from);
    if (st.isDirectory()) {
      count += copyTree(from, to, skipHidden);
    } else if (st.isFile()) {
      copyFileSync(from, to);
      count++;
    }
  }
  return count;
}

if (!existsSync('game') || !statSync('game').isDirectory()) {
  throw new Error('game/: missing — the entry needs a game/ directory with index.html');
}

// Clear the previous run's output so a stale screenshot or dossier can never
// leak into this run: the output is exactly this run's files, nothing else.
for (const stale of ['game', 'screenshots', 'dossier.json']) {
  const p = join(outDir, stale);
  if (existsSync(p)) rmSync(p, { recursive: true, force: true });
}

const gameFiles = copyTree('game', join(outDir, 'game'));

const shotsDir = 'screenshots';
if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
  throw new Error('screenshots/: missing — the entry needs 3 or 4 screenshot images in screenshots/');
}
const shots = readdirSync(shotsDir)
  .filter((n) => !n.startsWith('.'))
  .filter((n) => statSync(join(shotsDir, n)).isFile())
  .sort();
if (shots.length < 3 || shots.length > 4) {
  throw new Error(`screenshots/: holds ${shots.length} image(s), but the entry needs 3 or 4`);
}
const shotFiles = copyTree(shotsDir, join(outDir, 'screenshots'), true);

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

console.log(
  `Zeronom's Garden: ${gameFiles} game files, ${shotFiles} screenshots, dossier ${dossier.length} bytes -> ${outDir}`,
);
