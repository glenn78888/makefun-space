import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)));

const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: {
    max: 4,
    max_bytes: 262144,
  },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function sortCodeUnit(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function mirrorPlainTree(sourceDir: string, targetDir: string, skipHidden: boolean): number {
  rmSync(targetDir, { recursive: true, force: true });
  mkdirSync(targetDir, { recursive: true });

  let copiedFiles = 0;
  const walk = (relPath: string): void => {
    const absSource = relPath === '' ? sourceDir : join(sourceDir, relPath);
    const absTarget = relPath === '' ? targetDir : join(targetDir, relPath);
    const entries = readdirSync(absSource).sort(sortCodeUnit);

    for (const name of entries) {
      if (skipHidden && name.startsWith('.')) continue;
      const nextRel = relPath === '' ? name : join(relPath, name);
      const srcPath = join(sourceDir, nextRel);
      const dstPath = join(targetDir, nextRel);
      const stat = lstatSync(srcPath);

      if (stat.isDirectory()) {
        mkdirSync(dstPath, { recursive: true });
        walk(nextRel);
      } else if (stat.isFile()) {
        copyFileSync(srcPath, dstPath);
        copiedFiles += 1;
      } else {
        throw new Error(`Refusing non-regular entry: ${nextRel}`);
      }
    }
  };

  walk('');
  return copiedFiles;
}

function resolveOutputDir(): string {
  const configured = process.env.MAKEFUN_OUTPUT_DIR;
  if (configured !== undefined && configured.trim() !== '') {
    return resolve(configured.trim());
  }
  return '/output';
}

const ALLOWED_SCREENSHOT_EXTS = new Set(['.png', '.jpg', '.jpeg']);

function assertInputsReady(gameDir: string, shotsDir: string): void {
  const indexPath = join(gameDir, 'index.html');
  if (!existsSync(indexPath) || !lstatSync(indexPath).isFile()) {
    throw new Error(`Missing required game entrypoint: ${indexPath}`);
  }
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    throw new Error(`Missing required screenshots directory: ${shotsDir}`);
  }
  const shotFiles = readdirSync(shotsDir)
    .filter((name) => !name.startsWith('.'))
    .sort(sortCodeUnit);
  if (shotFiles.length < 3 || shotFiles.length > 4) {
    throw new Error(`Expected 3 to 4 screenshots in ${shotsDir}, found ${shotFiles.length}`);
  }
  for (const name of shotFiles) {
    const ext = extname(name).toLowerCase();
    if (!ALLOWED_SCREENSHOT_EXTS.has(ext)) {
      throw new Error(`Unsupported screenshot extension in screenshots/${name}`);
    }
  }
}

function packageSubmission(): void {
  const sourceGameDir = join(REPO_ROOT, 'game');
  const sourceShotsDir = join(REPO_ROOT, 'screenshots');
  assertInputsReady(sourceGameDir, sourceShotsDir);

  const outputDir = resolveOutputDir();
  mkdirSync(outputDir, { recursive: true });

  const gameCount = mirrorPlainTree(sourceGameDir, join(outputDir, 'game'), true);
  const shotCount = mirrorPlainTree(sourceShotsDir, join(outputDir, 'screenshots'), true);

  const dossierBytes = buildDossier(outputDir, DOSSIER_CAPS);
  const dossierPath = join(outputDir, 'dossier.json');
  writeFileSync(dossierPath, dossierBytes);

  process.stdout.write(
    `Packaged Aphelion Charter -> ${outputDir} (${gameCount} game files, ${shotCount} screenshots, ${dossierBytes.byteLength} dossier bytes)\n`,
  );
}

try {
  packageSubmission();
} catch (error) {
  if (error instanceof DossierError) {
    const limitLabel = error.limit ? ` [limit=${error.limit}]` : '';
    process.stderr.write(`Dossier validation failed${limitLabel}: ${error.message}\n`);
  } else if (error instanceof Error) {
    process.stderr.write(`Packaging failed: ${error.message}\n`);
  } else {
    process.stderr.write(`Packaging failed: ${String(error)}\n`);
  }
  process.exitCode = 1;
}
