// Zeronom's Garden — entrypoint: copies game/ and screenshots/ into the
// output directory and writes dossier.json via the kit's buildDossier.
// Node 22, standard library only. Deterministic: same input, same bytes.
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The repo root is the directory containing this file — never process.cwd():
// the grader runs with cwd '/' and a read-only /bot. MAKEFUN_BOT_DIR, when
// set, names the same directory explicitly and takes precedence.
const rootDir = process.env.MAKEFUN_BOT_DIR ?? dirname(fileURLToPath(import.meta.url));
const gameDir = join(rootDir, 'game');
const shotsDir = join(rootDir, 'screenshots');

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

if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
  throw new Error('game/: missing — the entry needs a game/ directory with index.html');
}

// Clear the previous run's output so a stale screenshot or dossier can never
// leak into this run: the output is exactly this run's files, nothing else.
for (const stale of ['game', 'screenshots', 'dossier.json']) {
  const p = join(outDir, stale);
  if (existsSync(p)) rmSync(p, { recursive: true, force: true });
}

const gameFiles = copyTree(gameDir, join(outDir, 'game'));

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
