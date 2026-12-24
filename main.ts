// Neon Nomads — entrypoint for the make.fun best open world game bounty.
// Node 22, standard library only. It hands the game in: it copies this repository's
// game/ and screenshots/ into the output directory and writes /output/dossier.json
// with buildDossier from the kit's vendored library, so the judge can read the entry.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Run it twice: both runs must write the same bytes.

import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, copyFileSync, writeFileSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, DOSSIER_MAX_BYTES } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps for this bounty, as the kit's RULES.txt states them.
const GAME_MAX_ENTRIES = 993;
const GAME_MAX_BYTES = 48 * 1024 * 1024;
const GAME_PATH_MAX_BYTES = 1000;
const INDEX_HTML_MAX_BYTES = 1024 * 1024;
const SCREENSHOT_MAX_BYTES = 256 * 1024;
const SCREENSHOT_MIN_COUNT = 3;
const SCREENSHOT_MAX_COUNT = 4;

/** Recursively copy a directory tree (files only, no symlinks), sorted for determinism. */
function copyTree(sourceDir, targetDir) {
  mkdirSync(targetDir, { recursive: true });
  const entries = readdirSync(sourceDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const from = join(sourceDir, entry.name);
    const to = join(targetDir, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error(`refused: ${from} is a symbolic link (game/ holds plain files only)`);
    }
    if (entry.isDirectory()) copyTree(from, to);
    else if (entry.isFile()) copyFileSync(from, to);
  }
}

/** Walk a tree and return every file's repo-relative path and size. */
function listFiles(rootDir, relBase = '') {
  const found = [];
  const entries = readdirSync(rootDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const rel = relBase === '' ? entry.name : `${relBase}/${entry.name}`;
    const full = join(rootDir, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`refused: ${rel} is a symbolic link`);
    if (entry.isDirectory()) found.push(...listFiles(full, rel));
    else if (entry.isFile()) found.push({ rel, bytes: lstatSync(full).size });
  }
  return found;
}

function isPngOrJpeg(path) {
  const head = readFileSync(path).subarray(0, 8);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const isPng = head.equals(pngMagic);
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  return isPng || isJpeg;
}

/** My own pre-flight checks, in plain words, before buildDossier has the last word. */
function preflight(repoRoot, problems) {
  const gameDir = join(repoRoot, 'game');
  if (!existsSync(gameDir)) {
    problems.push('game/ is missing');
    return;
  }
  const gameFiles = listFiles(gameDir);
  const dirCount = new Set(gameFiles.map((f) => dirname(f.rel))).size;
  const totalEntries = gameFiles.length + dirCount;
  if (totalEntries > GAME_MAX_ENTRIES) {
    problems.push(`game/ holds ${totalEntries} files and directories (max ${GAME_MAX_ENTRIES})`);
  }
  const totalBytes = gameFiles.reduce((sum, f) => sum + f.bytes, 0);
  if (totalBytes > GAME_MAX_BYTES) {
    problems.push(`game/ comes to ${totalBytes} bytes (max ${GAME_MAX_BYTES})`);
  }
  for (const file of gameFiles) {
    if (Buffer.byteLength(file.rel) > GAME_PATH_MAX_BYTES) {
      problems.push(`game/${file.rel} is a path of ${Buffer.byteLength(file.rel)} bytes (max ${GAME_PATH_MAX_BYTES})`);
    }
  }
  const index = gameFiles.find((f) => f.rel === 'index.html');
  if (!index) problems.push('game/index.html is missing');
  else if (index.bytes > INDEX_HTML_MAX_BYTES) {
    problems.push(`game/index.html is ${index.bytes} bytes (max ${INDEX_HTML_MAX_BYTES})`);
  }

  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
    return;
  }
  const shots = readdirSync(shotsDir)
    .filter((name) => !name.startsWith('.'))
    .sort();
  if (shots.length < SCREENSHOT_MIN_COUNT) problems.push(`screenshots/ holds ${shots.length} images (need at least ${SCREENSHOT_MIN_COUNT})`);
  if (shots.length > SCREENSHOT_MAX_COUNT) problems.push(`screenshots/ holds ${shots.length} images (max ${SCREENSHOT_MAX_COUNT})`);
  for (const name of shots) {
    const path = join(shotsDir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`screenshots/${name}: bad name (letters, digits and . _ -, not starting with . or -)`);
    }
    if (lstatSync(path).size > SCREENSHOT_MAX_BYTES) {
      problems.push(`screenshots/${name} is over ${SCREENSHOT_MAX_BYTES} bytes`);
    }
    if (!isPngOrJpeg(path)) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
  }
}

// ---- hand the entry in ----

const problems = [];
try {
  preflight(repoRoot, problems);
} catch (err) {
  problems.push(`could not read the repository: ${err.message}`);
}
if (problems.length > 0) {
  console.error('main.ts: entry refused before the dossier was built:');
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exitCode = 1;
} else {
  mkdirSync(outDir, { recursive: true });
  copyTree(join(repoRoot, 'game'), join(outDir, 'game'));
  copyTree(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));
  try {
    // The grader runs this program twice and requires the same bytes both times,
    // so build the dossier twice here and refuse to hand in a drifting one.
    const dossier = buildDossier(outDir, {
      text_max_bytes: 163840,
      screenshots: { max: SCREENSHOT_MAX_COUNT, max_bytes: DOSSIER_MAX_BYTES },
      game_max_files: GAME_MAX_ENTRIES,
      game_max_bytes: GAME_MAX_BYTES,
      game_path_max_bytes: GAME_PATH_MAX_BYTES,
    });
    const dossierAgain = buildDossier(outDir, {
      text_max_bytes: 163840,
      screenshots: { max: SCREENSHOT_MAX_COUNT, max_bytes: DOSSIER_MAX_BYTES },
      game_max_files: GAME_MAX_ENTRIES,
      game_max_bytes: GAME_MAX_BYTES,
      game_path_max_bytes: GAME_PATH_MAX_BYTES,
    });
    // buildDossier returns a Uint8Array: compare the bytes, not the objects.
    const sameBytes = dossier.length === dossierAgain.length
      && dossier.every((byte, i) => byte === dossierAgain[i]);
    if (!sameBytes) {
      console.error('main.ts: dossier is not deterministic across builds; refusing to hand in.');
      process.exit(1);
    } else {
      writeFileSync(join(outDir, 'dossier.json'), dossier);
    }
    const gameFiles = listFiles(join(outDir, 'game'));
    const shotFiles = readdirSync(join(outDir, 'screenshots')).filter((n) => !n.startsWith('.'));
    console.log(
      `Neon Nomads handed in: ${gameFiles.length} game files, `
      + `${shotFiles.length} screenshots, dossier.json ${dossier.length} bytes.`,
    );
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
