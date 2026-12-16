import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ROOT = resolve('.');
const OUT_DIR = join(ROOT, 'screenshots');
const PREVIEW_DIR = join(ROOT, 'scratch', 'shot_previews');
mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(PREVIEW_DIR, { recursive: true });

const SHOTS = [
  { file: join(OUT_DIR, '1-explore.png'), query: '?shot=explore&seed=1' },
  { file: join(OUT_DIR, '2-scan.png'), query: '?shot=scan&seed=1' },
  { file: join(OUT_DIR, '3-surface.png'), query: '?shot=surface&seed=1' },
  { file: join(OUT_DIR, '4-end.png'), query: '?shot=end&seed=1' },
  { file: join(PREVIEW_DIR, 'preview-map.png'), query: '?shot=map&seed=1' },
];

if (!existsSync(CHROME)) {
  throw new Error(`Google Chrome not found at ${CHROME}`);
}

const server = spawn(process.execPath, ['serve.ts', '--port', '8080'], {
  cwd: ROOT,
  stdio: ['ignore', 'pipe', 'pipe'],
});

await new Promise((resolveReady, rejectReady) => {
  const timer = setTimeout(() => rejectReady(new Error('Timed out waiting for serve.ts')), 5000);
  server.stdout.on('data', (chunk) => {
    if (String(chunk).includes('localhost:8080')) {
      clearTimeout(timer);
      resolveReady();
    }
  });
  server.stderr.on('data', (chunk) => {
    process.stderr.write(chunk);
  });
  server.on('exit', (code) => {
    clearTimeout(timer);
    rejectReady(new Error(`serve.ts exited early with code ${code}`));
  });
});

try {
  for (const shot of SHOTS) {
    const url = `http://localhost:8080/${shot.query}`;
    execFileSync(
      CHROME,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--hide-scrollbars',
        '--force-device-scale-factor=1',
        '--window-size=960,600',
        '--virtual-time-budget=3000',
        `--screenshot=${shot.file}`,
        url,
      ],
      { stdio: 'pipe' },
    );
    const bytes = statSync(shot.file).size;
    console.log(`Captured ${shot.file} (${(bytes / 1024).toFixed(1)} KiB)`);
  }
} finally {
  server.kill('SIGTERM');
}
