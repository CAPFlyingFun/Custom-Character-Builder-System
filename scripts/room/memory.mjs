/**
 * WHAT THE ROOM HOLDS IN MEMORY, OPENED AS A PHONE (Joshua, 2026-12-28: WEAR NEW SKIN restarted his iPhone's app).
 *   npm run build; node scripts/room/memory.mjs [case ...]      (OUT=<dir> W=430 H=932 DSF=3 SETTLE=20)
 * Cases: meshy (`?herbody=meshy`), own (our skin as her body, `?herbody=own`), wear (her Meshy body with the game skin
 * over her, `?bakeroom` and the probe's gameSkin('own')). Each in a fresh browser, so one does not count another's.
 * Read every half second from the page opening until SETTLE s after she is shown: the renderer's and the GPU process's
 * resident memory (the build machine's software renderer keeps the graphics' own allocations in the GPU process), and,
 * once she is shown and the garbage collected, the page's JS heap and its array buffers (CDP Runtime.getHeapUsage).
 * Not a phone's numbers: the same page set against itself.
 */
import path from 'node:path';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const ROOT = '/home/claude/custom-character-builder-system';
const require = createRequire(path.join(ROOT, 'package.json'));
const { chromium } = require('playwright');
const { preview } = await import(path.join(ROOT, 'node_modules/vite/dist/node/index.js'));

const OUT = process.env.OUT ?? '/tmp/ccbs-memory';
mkdirSync(OUT, { recursive: true });
const W = Number(process.env.W ?? 430), H = Number(process.env.H ?? 932), DSF = Number(process.env.DSF ?? 3), SETTLE = Number(process.env.SETTLE ?? 20);
const CASES = process.argv.slice(2).length ? process.argv.slice(2) : ['meshy', 'own'];
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const server = await preview({ root: ROOT, preview: { host: '127.0.0.1', port: 4380, strictPort: false, open: false }, logLevel: 'error' });
const base = server.resolvedUrls.local[0];
const exe = (() => { if (existsSync(chromium.executablePath())) return undefined; const b = process.env.PLAYWRIGHT_BROWSERS_PATH ?? '/opt/pw-browsers'; for (const n of ['chromium/chrome-linux/chrome', 'chromium']) { const p = path.join(b, n); if (existsSync(p)) return p; } return undefined; })();

/** Resident memory (MB) of the browser's renderer and GPU processes, by their command lines. */
function processes() {
  const out = { renderer: 0, gpu: 0 };
  for (const pid of readdirSync('/proc').filter((d) => /^\d+$/.test(d))) {
    let cmd = '';
    try { cmd = readFileSync(`/proc/${pid}/cmdline`, 'utf8'); } catch { continue; }
    if (!/chrom/i.test(cmd)) continue;
    const kind = cmd.includes('--type=renderer') ? 'renderer' : cmd.includes('--type=gpu-process') ? 'gpu' : null;
    if (!kind) continue;
    try { const m = readFileSync(`/proc/${pid}/status`, 'utf8').match(/VmRSS:\s+(\d+)\s+kB/); if (m) out[kind] += Number(m[1]) / 1024; } catch { /* gone */ }
  }
  return out;
}

const QUERY = { meshy: '?herbody=meshy', own: '?herbody=own', wear: '?bakeroom&herbody=meshy' };
const results = {};
for (const name of CASES) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc'], executablePath: exe });
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DSF, serviceWorkers: 'block', hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await context.newCDPSession(page);
  const samples = [];
  let shownAt = null;
  const t0 = Date.now();
  const timer = setInterval(() => { const p = processes(); samples.push({ t: (Date.now() - t0) / 1000, ...p, sum: p.renderer + p.gpu }); }, 500);
  log(name, 'opening', QUERY[name]);
  await page.goto(base + QUERY[name], { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('[data-field="sarahlab-status"]')?.dataset.model === 'v2-body', null, { timeout: 900_000 });
  // she is shown once the opening cover is gone
  await page.waitForFunction(() => { const c = document.querySelector('[data-role="sarahlab-opening-cover"]'); return !c || getComputedStyle(c).display === 'none'; }, null, { timeout: 900_000 });
  shownAt = (Date.now() - t0) / 1000;
  log(name, 'shown at', shownAt.toFixed(1), 's');
  if (name === 'wear') {
    await page.evaluate(async () => { await globalThis.__sarahLabCloth.gameSkin('own'); });
    await page.waitForFunction(() => globalThis.__sarahLabCloth.gameSkin()?.size === 'own', null, { timeout: 900_000, polling: 2000 }).catch((e) => log('wear wait', e.message));
    log(name, 'game skin worn at', ((Date.now() - t0) / 1000).toFixed(1), 's');
  }
  await page.waitForTimeout(SETTLE * 1000);
  clearInterval(timer);
  await cdp.send('HeapProfiler.collectGarbage');
  const heap = await cdp.send('Runtime.getHeapUsage');
  const status = await page.evaluate(() => { const s = document.querySelector('[data-field="sarahlab-status"]'); return s ? { ...s.dataset } : null; });
  const peak = samples.reduce((m, s) => (s.sum > m.sum ? s : m), { sum: 0 });
  const last = samples[samples.length - 1];
  results[name] = {
    query: QUERY[name], shownAt, status,
    peakMB: { renderer: +peak.renderer.toFixed(0), gpu: +peak.gpu.toFixed(0), sum: +peak.sum.toFixed(0), at: peak.t },
    settledMB: { renderer: +last.renderer.toFixed(0), gpu: +last.gpu.toFixed(0), sum: +last.sum.toFixed(0) },
    heapMB: { used: +(heap.usedSize / 1048576).toFixed(0), arrayBuffers: +((heap.backingStorageSize ?? 0) / 1048576).toFixed(0), embedder: +((heap.embedderHeapUsedSize ?? 0) / 1048576).toFixed(0) },
    errors,
  };
  writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify({ ...results[name], samples }, null, 1));
  log(name, JSON.stringify(results[name]));
  await browser.close();
}
writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(results, null, 1));
await server.close();
log('done', OUT);
