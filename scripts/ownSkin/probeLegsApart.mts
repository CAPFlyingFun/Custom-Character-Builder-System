/**
 * OUR LEGS APART, MEASURED FROM THE ROOM, OVER OUR OPENING (2026-12-24; ownBody.ts `setOurLegsApart` says why): where the
 * room draws each point of our skin as her body with her legs apart, for the garments designed in that pose
 * (designPose.ts), as `scripts/probe-legs-apart.mjs` measured hers -- the same room, outfit, pose and size: her athletic
 * bikini (her points' slip is kept only while a designed garment is worn), LEGS APART at 100 %, each point's CARRY from
 * its rest place to where it is drawn seen from her pelvis bone as it stood at rest, settled against her slip as laid
 * (the room's `poseCarry`). Kept for our opening's zone (our lips' points, `sarah-own-lips.bin`) and the ring of our
 * places round it, one drawn point a place: `public/models/sarah-own-legs-apart.bin` -- 'OLA1', Uint32 count, Uint32
 * points (drawn), Float32 carries (three each, metres, her rest frame).
 *
 * Run it after our body file is made again (`bodyFile.mts`) or anything changes how the room draws LEGS APART, then build.
 *
 *     npx tsx scripts/ownSkin/probeLegsApart.mts      (NO_BUILD=1 to use dist/ as it is; OUT=another file)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import { decodeLink } from '../../src/sarahlab/gameSkin/link';
import { readOwnLips } from '../../src/sarahlab/ownBody';
import { ATHLETIC_BOTTOM } from '../../src/sarahlab/athleticBottomStencil';
import { gltfIo } from '../preview/body.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.resolve(ROOT, process.env.OUT ?? 'public/models/sarah-own-legs-apart.bin');
const log = (...a: unknown[]) => console.log('[our legs apart]', ...a);
/** As probe-legs-apart.mjs: her hips' box (metres, her rest frame), her pelvis bone, her outfit, pose and size. GAME TUNING. */
const BOX = { lo: [-0.32, 0.64, -0.32], hi: [0.32, 1.12, 0.24] };
const PELVIS = 'Bone_000', OUTFIT = 'bikini', POSE = 'apart', SIZE = 100, STEP_M = 0.00005;
const { scale, offset } = ATHLETIC_BOTTOM.field.toMetres;

// our opening's zone and the ring round it, a drawn point a place
const lb = readFileSync(path.join(ROOT, 'public/models/game/sarah-own-link.bin'));
const link = decodeLink(lb.buffer.slice(lb.byteOffset, lb.byteOffset + lb.byteLength));
const lp = readFileSync(path.join(ROOT, 'public/models/sarah-own-lips.bin'));
const lips = readOwnLips(lp.buffer.slice(lp.byteOffset, lp.byteOffset + lp.byteLength));
const io = await gltfIo();
const doc = await io.read(path.join(ROOT, 'public/models/sarah-own-body.glb'));
let prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) if (p.getAttribute('POSITION')!.getCount() > prim.getAttribute('POSITION')!.getCount()) prim = p;
const index = prim.getIndices()!.getArray() as ArrayLike<number>, n = prim.getAttribute('POSITION')!.getCount();
if (n !== link.placeOf.length) throw new Error(`our body file has ${n} points, its link ${link.placeOf.length}`);
const places = link.corners.length / 3, kept = new Uint8Array(places);
for (let i = 0; i < lips.index.length; i++) kept[link.placeOf[lips.index[i]]] = 1;
const zoneOnly = kept.slice();
for (let t = 0; t < index.length; t += 3) for (let e = 0; e < 3; e++) {
  const a = link.placeOf[index[t + e]], b = link.placeOf[index[t + (e + 1) % 3]];
  if (zoneOnly[a] && !zoneOnly[b]) kept[b] = 1;
  if (zoneOnly[b] && !zoneOnly[a]) kept[a] = 1;
}
const firstOf = new Int32Array(places).fill(-1); for (let p = 0; p < n; p++) if (firstOf[link.placeOf[p]] < 0) firstOf[link.placeOf[p]] = p;

if (!process.env.NO_BUILD) await build({ root: ROOT, logLevel: 'error' });
const server = await preview({ root: ROOT, preview: { host: '127.0.0.1', port: 4344, strictPort: false, open: false }, logLevel: 'error' });
const exe = (() => { if (existsSync(chromium.executablePath())) return undefined; const b = process.env.PLAYWRIGHT_BROWSERS_PATH ?? '/opt/pw-browsers'; for (const nm of ['chromium/chrome-linux/chrome', 'chromium']) { const p = path.join(b, nm); if (existsSync(p)) return p; } return undefined; })();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader'], executablePath: exe });
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 1 });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const press = (a: string) => page.evaluate((x) => (document.querySelector(`[data-action="${x}"]`) as HTMLElement | null)?.click(), a);
  const text = (a: string) => page.evaluate((x) => document.querySelector(`[data-action="${x}"]`)?.textContent ?? '', a);
  const hook = (k: string, ...a: unknown[]) => page.evaluate(([name, args]) => JSON.parse(JSON.stringify((globalThis as any).__sarahLabCloth[name as string](...(args as unknown[])) ?? null)), [k, a] as const);
  const run = (s: number) => page.evaluate((x) => (globalThis as any).__sarahLabCloth.animate(x), s);
  await page.goto(server.resolvedUrls!.local[0] + '?probe=cloth&herbody=own', { waitUntil: 'load' });
  await page.waitForFunction(() => (document.querySelector('[data-field="sarahlab-status"]') as HTMLElement | null)?.dataset.model === 'v2-body', null, { timeout: 600_000 });
  await page.waitForTimeout(6000);
  await press(`sarahlab:outfit:builtin:${OUTFIT}`);
  let outfit = '';
  for (let k = 0; k < 240; k++) { outfit = await text('sarahlab:outfit'); if (outfit.includes(OUTFIT) && !outfit.includes('…')) break; await page.waitForTimeout(500); }
  if (!outfit.includes(OUTFIT)) throw new Error(`the room has no outfit ${OUTFIT}`);
  await page.waitForTimeout(4000);
  const ours = await hook('ownLips');
  if (!ours?.ourBody) throw new Error('the room did not open on our skin as her body');
  await hook('hold', true);
  await press(`sarahlab:${POSE}`); await run(1);
  await hook('bump', SIZE); await run(3);
  let state: any = null;
  for (let k = 0; k < 40; k++) { state = await hook('paintFieldState'); if (state?.field?.on?.some((v: number) => v > 0.5) && state.slip?.solved > 0) break; await run(0.5); await page.waitForTimeout(500); }
  if (!(state?.slip?.solved > 0)) throw new Error('her bikini bottom\'s field never came in: her slip is not kept');
  await run(1);
  const units = (p: number[]) => p.map((v, k) => (v - offset[k]) / scale);
  const got = await page.evaluate(([pelvis, lo, hi, step]) => (globalThis as any).__sarahLabCloth.poseCarry(pelvis, lo, hi, step), [PELVIS, units(BOX.lo), units(BOX.hi), STEP_M / scale] as const);
  if (!got) throw new Error('the room gave no carry');
  const bytes = Buffer.from(got.data, 'base64'), carry = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
  if (carry.length !== n * 3) throw new Error(`the room's body has ${carry.length / 3} points, our body file ${n}`);
  const pts: number[] = [], vals: number[] = [];
  for (let q = 0; q < places; q++) { if (!kept[q]) continue; const p = firstOf[q]; pts.push(p); for (let k = 0; k < 3; k++) vals.push(carry[p * 3 + k] * scale); }
  const out = Buffer.alloc(8 + pts.length * 16); out.write('OLA1', 0, 'latin1'); out.writeUInt32LE(pts.length, 4);
  Buffer.from(Uint32Array.from(pts).buffer).copy(out, 8); Buffer.from(Float32Array.from(vals).buffer).copy(out, 8 + pts.length * 4);
  writeFileSync(OUT, out);
  const mm = (v: number) => (v * scale * 1000).toFixed(3);
  log(`wrote ${path.relative(ROOT, OUT)}: ${pts.length} places (our opening's ${lips.index.length} points and the ring round it), ${out.length} bytes`);
  log(`looked up with it, the room's points are back where it drew them: of the ${got.offNear.vertices} inside the bottom's block 99 in 100 within ${mm(got.offNear.most)} mm, the worst ${mm(got.offNear.worst)} mm`);
  if (errors.length) log('page errors', errors.slice(-5).join(' | '));
} finally { await browser.close(); server.httpServer.close(); }
