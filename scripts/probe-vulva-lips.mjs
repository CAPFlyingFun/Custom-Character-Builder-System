/**
 * HER OPENING'S LIPS, MEASURED FROM THE ROOM (2026-12-21; Joshua, of our own skin: "work on the remaining body parts as it will
 * affect the clothing especially around the opening"; of the next step, "keep working"). The room rebuilds her opening's area
 * as a mesh of its own (`vulvaMesh.ts`, `vulvaPatch.ts`): at rest it is her skin, only finer, and bare her outer lips are shaped
 * on it (`VULVA_OPEN`: rounded rises 15 mm high beside her split, as approved). Our own skin takes that shape from here
 * (`src/sarahlab/ownSkin/lips.ts`): what the room's lips add to her skin, at each point of its area.
 *
 * The room is opened as the site opens it (the Female Base Model at 0%, not pregnant: what our own skin is laid on, the room's
 * 0% -- `scripts/data/sarah-v2-shaped-0.bin`) with the bake room's hooks, her outfit taken off (bare: all of her lips' shape),
 * standing. It is asked for her skin and her opening's area as they are before her bones move them (`bodyPoints('shaped')`,
 * `vulvaPoints('shaped')`, her mesh's units) and each of the area's points' place on her skin (her three points and their
 * weights): the lips' move is the area's point less her skin there. What is written is `LIPS_BIN`, her REST frame (metres, +y
 * up, +z her front; her mesh's units taken there as our own skin's scripts take them: `REST`): little-endian Uint32 version
 * (1), Uint32 points, Uint32 triangles; then each point's place on her skin as it is at rest (Float32 x 3), its move (Float32 x
 * 3), and the triangles (Uint32 x 3). Every number is MEASURED by the room.
 *
 * Run it again after anything changes how the room draws her opening bare at rest (VULVA_OPEN's lips, its bake), then lay our
 * own skin again (`scripts/ownSkin/trunk.mts`).
 *
 *     node scripts/probe-vulva-lips.mjs      (NO_BUILD=1; OUT=another file to write instead)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { build, preview } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LIPS_BIN = 'scripts/data/sarah-v2-vulva-lips.bin';
const OUT = path.resolve(ROOT, process.env.OUT ?? LIPS_BIN);
const log = (...a) => console.log('[lips]', ...a);
/** her mesh's units to her rest metres, as our own skin's scripts read `sarah-v2-shaped-0.bin` (`scripts/ownSkin/stage.mts`) */
const REST = { scale: 0.89974678, offset: [0, 0.8002533, -0.0340415] };
const rest = (x, k) => REST.scale * x + REST.offset[k];
const f32 = (b64) => { const b = Buffer.from(b64, 'base64'); return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); };

if (!process.env.NO_BUILD) await build({ root: ROOT, logLevel: 'error' });
const server = await preview({ root: ROOT, preview: { host: '127.0.0.1', port: 4344, strictPort: false, open: false }, logLevel: 'error' });
const exe = (() => { if (existsSync(chromium.executablePath())) return undefined; const b = process.env.PLAYWRIGHT_BROWSERS_PATH ?? '/opt/pw-browsers'; for (const n of ['chromium/chrome-linux/chrome', 'chromium']) { const p = path.join(b, n); if (existsSync(p)) return p; } return undefined; })();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader'], executablePath: exe });
try {
  const page = await browser.newPage({ viewport: { width: 700, height: 700 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const hook = (n, ...a) => page.evaluate(async ([k, b]) => JSON.parse(JSON.stringify((await globalThis.__sarahLabCloth[k](...b)) ?? null)), [n, a]);
  const text = (a) => page.evaluate((x) => document.querySelector(`[data-action="${x}"]`)?.textContent ?? '', a);
  await page.goto(server.resolvedUrls.local[0] + '?bakeroom', { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('[data-field="sarahlab-status"]')?.dataset.model === 'v2-body', null, { timeout: 600_000 });
  if ((await text('sarahlab:pregnant')).includes('ON')) throw new Error('the room opened her pregnant: our own skin is laid on her not pregnant');
  log('outfit', await hook('wearOutfitNamed', 'none'));
  await page.waitForTimeout(3000);
  await hook('animate', 2);
  // her skin's folds repaired and nothing stepped since
  for (let k = 0; k < 120; k++) { const c = await hook('crease'); if (!c?.pending) break; await page.waitForTimeout(250); }
  await page.waitForTimeout(1500);
  const her = f32(await hook('bodyPoints', 'shaped')), area = await hook('vulvaPoints', 'shaped');
  if (!area?.shown) throw new Error('the room drew no opening of hers');
  const A = f32(area.points), bary = f32(area.bary), src = area.src, n = A.length / 3, tris = area.index.length / 3;
  const out = Buffer.alloc(12 + n * 24 + tris * 12);
  out.writeUInt32LE(1, 0); out.writeUInt32LE(n, 4); out.writeUInt32LE(tris, 8);
  let most = 0, moved = 0;
  for (let p = 0; p < n; p++) {
    for (let k = 0; k < 3; k++) {
      let u = 0; for (let c = 0; c < 3; c++) u += bary[p * 3 + c] * her[src[p * 3 + c] * 3 + k];
      out.writeFloatLE(rest(u, k), 12 + (p * 3 + k) * 4);
      out.writeFloatLE(REST.scale * (A[p * 3 + k] - u), 12 + n * 12 + (p * 3 + k) * 4);
    }
    const m = REST.scale * Math.hypot(...[0, 1, 2].map((k) => A[p * 3 + k] - [0, 1, 2].reduce((s, c) => s + bary[p * 3 + c] * her[src[p * 3 + c] * 3 + k], 0)));
    most = Math.max(most, m); if (m > 1e-4) moved++;
  }
  area.index.forEach((v, i) => out.writeUInt32LE(v, 12 + n * 24 + i * 4));
  // (her skin as the room has it now against the one our own skin is laid on, where the area is)
  const base = readFileSync(path.join(ROOT, 'scripts/data/sarah-v2-shaped-0.bin')), b0 = new Float32Array(base.buffer, base.byteOffset, base.byteLength / 4);
  let off = 0; for (const v of new Set(src)) off = Math.max(off, REST.scale * Math.hypot(her[v * 3] - b0[v * 3], her[v * 3 + 1] - b0[v * 3 + 1], her[v * 3 + 2] - b0[v * 3 + 2]));
  mkdirSync(path.dirname(OUT), { recursive: true });
  writeFileSync(OUT, out);
  log(`wrote ${path.relative(ROOT, OUT)}: ${n} points, ${tris} triangles (${out.length} bytes); her lips move ${moved} of them, ${(most * 1000).toFixed(1)} mm at the most`);
  log(`her skin there as the room has it now, against sarah-v2-shaped-0.bin: ${(off * 1000).toFixed(2)} mm at the most`);
  if (errors.length) log('page errors', errors.slice(-5).join(' | '));
} finally { await browser.close(); server.httpServer.close(); }
