/**
 * IS A CLOSED ROOM LET GO? (PocketForge's agent, 2026-12-02: "open and dispose a room several times and check memory
 * returns to where it started"). On the dev server, leakRoom.html opens a room in code, draws it until she is shown,
 * disposes it; then the browser's garbage is collected and what is left is read: each closed room's scene, its own
 * object and its controls (WeakRefs -- gone when let go), the page's listeners on document and window, and the heap.
 *   node scripts/room/leak.mjs [rounds=3]      (OUT=<dir> for leak.json; SNAPSHOT=1 a heap snapshot after the last)
 */
import path from 'node:path';
import { writeFileSync, existsSync, mkdirSync, createWriteStream } from 'node:fs';
import { createRequire } from 'node:module';

const ROOT = '/home/claude/custom-character-builder-system';
const require = createRequire(path.join(ROOT, 'package.json'));
const { chromium } = require('playwright');
const { createServer } = await import(path.join(ROOT, 'node_modules/vite/dist/node/index.js'));
const rounds = Number(process.argv[2] ?? 3), OUT = process.env.OUT ?? ROOT;
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const server = await createServer({ root: ROOT, configFile: path.join(ROOT, 'vite.config.ts'), server: { host: '127.0.0.1', port: 4380 }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const exe = (() => { if (existsSync(chromium.executablePath())) return undefined; const b = process.env.PLAYWRIGHT_BROWSERS_PATH ?? '/opt/pw-browsers'; for (const n of ['chromium/chrome-linux/chrome', 'chromium']) { const p = path.join(b, n); if (existsSync(p)) return p; } return undefined; })();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader'], executablePath: exe });
const context = await browser.newContext({ viewport: { width: 600, height: 600 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => { errors.push(e.message); log('PAGE ERROR', e.message); });
const cdp = await context.newCDPSession(page);
const heap = async () => {
  for (let k = 0; k < 3; k++) { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(300); }
  const u = await cdp.send('Runtime.getHeapUsage');
  return { usedMB: +(u.usedSize / 1048576).toFixed(1), backingMB: u.backingStorageSize !== undefined ? +(u.backingStorageSize / 1048576).toFixed(1) : null, embedderMB: u.embedderHeapUsedSize !== undefined ? +(u.embedderHeapUsedSize / 1048576).toFixed(1) : null };
};
const out = { rounds: [] };
const save = () => { mkdirSync(OUT, { recursive: true }); writeFileSync(path.join(OUT, 'leak.json'), JSON.stringify({ ...out, errors }, null, 1)); };
try {
  await page.goto(base + 'scripts/room/leakRoom.html', { waitUntil: 'load' });
  await page.waitForFunction(() => !!globalThis.__roomLeak, null, { timeout: 600_000 });
  out.start = { heap: await heap(), state: await page.evaluate(() => globalThis.__roomLeak.state()) };
  log('start', JSON.stringify(out.start.heap));
  for (let r = 1; r <= rounds; r++) {
    const opened = await page.evaluate(() => globalThis.__roomLeak.open());
    log('open', r, JSON.stringify({ shown: opened.shown, openMs: opened.openMs }));
    await page.waitForTimeout(3000);
    const openHeap = await heap();
    await page.evaluate(() => globalThis.__roomLeak.close());
    await page.waitForTimeout(1500);
    const closedHeap = await heap();
    // (a WeakRef is held to the end of the job it was read in: read again in a later one)
    const state = await page.evaluate(() => globalThis.__roomLeak.state());
    out.rounds.push({ round: r, opened, openHeap, closedHeap, state });
    log('closed', r, JSON.stringify({ open: openHeap, closed: closedHeap, alive: state.alive, listeners: state.listeners.length, before: state.listenersBefore.length, leftOnBody: state.leftOnBody }));
    save();
  }
  if (process.env.SNAPSHOT === '1') {
    const file = path.join(OUT, 'after.heapsnapshot'), w = createWriteStream(file);
    cdp.on('HeapProfiler.addHeapSnapshotChunk', (c) => w.write(c.chunk));
    await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
    await new Promise((r) => w.end(r));
    log('snapshot', file);
  }
} finally {
  save();
  await browser.close();
  await server.close();
}
