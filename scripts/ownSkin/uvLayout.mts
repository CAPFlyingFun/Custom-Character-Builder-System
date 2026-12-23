/**
 * OUR OWN SKIN'S PICTURE LAYOUT, TRIED WITHOUT THE GAME FILE (`src/sarahlab/ownSkin/uvLayout.ts`): reads a lay
 * (`own-trunk.json`), its places as `make.mts --own` takes them (her lips' moves on, her navel laid flat, her teeth and tongue
 * left out), lays its picture out a piece a part, says how each large piece came out, and draws the layout -- each piece its
 * own colour, a checker a centimetre square over it (a stretched square is a stretched piece), the triangles turned over red.
 *
 *   npx tsx scripts/ownSkin/uvLayout.mts <lay dir> [--side 2048] [--out <dir>]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';
import { templateTriangles } from '../../src/sarahlab/ownSkin/template';
import { navelMove } from '../../src/sarahlab/ownSkin/patches';
import { ownChartOf, ownLayout } from '../../src/sarahlab/ownSkin/uvLayout';

const args = process.argv.slice(2), dir = args[0];
const arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const side = Number(arg('side', '2048')), out = arg('out', dir);
const d = JSON.parse(readFileSync(`${dir}/own-trunk.json`, 'utf8')) as { pos: number[]; quads: number[]; part: number[]; col: number[]; lips?: { index: number[]; move: number[] }; navel?: { normal: number[]; out: number[]; bowl: number[] } };
const all = d.pos.length / 3, P = Float64Array.from(d.pos);
d.lips?.index.forEach((v, i) => { for (let c = 0; c < 3; c++) P[v * 3 + c] += d.lips!.move[i * 3 + c]; });
if (d.navel) for (let v = 0; v < all; v++) { const mv = navelMove(d.navel.out[v], d.navel.bowl[v], 0.5); if (mv) for (let c = 0; c < 3; c++) P[v * 3 + c] += mv * d.navel.normal[c]; }
const tris = templateTriangles({ count: all, quads: Uint32Array.from(d.quads), part: Uint8Array.from(d.part) } as never, P);
const OUT = new Set([32, 33, 34]), keep = new Int32Array(all).fill(-1), kept: number[] = [];
for (let v = 0; v < all; v++) if (!OUT.has(d.part[v])) { keep[v] = kept.length; kept.push(v); }
const index: number[] = [];
for (let t = 0; t < tris.length; t += 3) { const a = keep[tris[t]], b = keep[tris[t + 1]], c = keep[tris[t + 2]]; if (a >= 0 && b >= 0 && c >= 0) index.push(a, b, c); }
const m = kept.length, pos = new Float64Array(m * 3);
kept.forEach((v, i) => { for (let c = 0; c < 3; c++) pos[i * 3 + c] = P[v * 3 + c]; });
const normal = new Float64Array(m * 3);
for (let t = 0; t < index.length; t += 3) {
  const a = index[t], b = index[t + 1], c = index[t + 2];
  const e = [pos[b * 3] - pos[a * 3], pos[b * 3 + 1] - pos[a * 3 + 1], pos[b * 3 + 2] - pos[a * 3 + 2]], f = [pos[c * 3] - pos[a * 3], pos[c * 3 + 1] - pos[a * 3 + 1], pos[c * 3 + 2] - pos[a * 3 + 2]];
  const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
  for (const v of [a, b, c]) for (let k = 0; k < 3; k++) normal[v * 3 + k] += n[k];
}
for (let v = 0; v < m; v++) { const l = Math.hypot(normal[v * 3], normal[v * 3 + 1], normal[v * 3 + 2]) || 1; for (let k = 0; k < 3; k++) normal[v * 3 + k] /= l; }
const chartOfPlace = Int32Array.from(kept, (v) => ownChartOf(d.part[v], d.col[v]));
const t0 = Date.now();
const L = ownLayout({ pos, normal, index: Uint32Array.from(index), chartOfPlace, side, padding: 4, log: (s) => console.log(s) });
console.log(`laid out in ${((Date.now() - t0) / 1000).toFixed(1)} s: ${L.pieces} pieces, ${L.old.length} points drawn, ${L.flipped} turned over, ${L.ppm.toFixed(0)} px a metre`);
const worst = L.report.slice().sort((a, b) => a.low - b.low).slice(0, 8);
console.log('most squeezed pieces:', worst.map((r) => `${r.chart} (${r.triangles} tris) ${r.low}..${r.high} cuts ${r.cuts}`).join('; '));
// the picture: each triangle filled, its piece's colour times a 1 cm checker of its own 3D place
const img = new Uint8Array(side * side * 3).fill(30);
const hue = (k: number) => { const h = (k * 0.618034) % 1, s = 0.55, v = 0.9, i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s); return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6]; };
const pieceOf = new Int32Array(L.old.length); { const parent = Int32Array.from({ length: L.old.length }, (_, i) => i); const find = (a: number): number => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; }; for (let t = 0; t < L.index.length; t += 3) { parent[find(L.index[t + 1])] = find(L.index[t]); parent[find(L.index[t + 2])] = find(L.index[t]); } const ids = new Map<number, number>(); for (let i = 0; i < pieceOf.length; i++) { const r = find(i); if (!ids.has(r)) ids.set(r, ids.size); pieceOf[i] = ids.get(r)!; } }
for (let t = 0; t < L.index.length; t += 3) {
  const v = [L.index[t], L.index[t + 1], L.index[t + 2]], x = v.map((k) => L.uv[k * 2] * side), y = v.map((k) => L.uv[k * 2 + 1] * side);
  const g = v.map((k) => [pos[L.old[k] * 3], pos[L.old[k] * 3 + 1], pos[L.old[k] * 3 + 2]]);
  const area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]); if (!area) continue;
  const col = area < 0 ? [1, 0.1, 0.1] : hue(pieceOf[v[0]]);
  for (let py = Math.max(0, Math.floor(Math.min(...y))); py <= Math.min(side - 1, Math.ceil(Math.max(...y))); py++) for (let px = Math.max(0, Math.floor(Math.min(...x))); px <= Math.min(side - 1, Math.ceil(Math.max(...x))); px++) {
    const cx = px + 0.5, cy = py + 0.5;
    const w0 = ((x[1] - cx) * (y[2] - cy) - (x[2] - cx) * (y[1] - cy)) / area, w1 = ((x[2] - cx) * (y[0] - cy) - (x[0] - cx) * (y[2] - cy)) / area, w2 = 1 - w0 - w1;
    if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
    const gp = [0, 1, 2].map((k) => w0 * g[0][k] + w1 * g[1][k] + w2 * g[2][k]);
    const chk = (Math.floor(gp[0] * 100) + Math.floor(gp[1] * 100) + Math.floor(gp[2] * 100)) & 1 ? 1 : 0.72;
    for (let k = 0; k < 3; k++) img[(py * side + px) * 3 + k] = Math.round(255 * col[k] * (area < 0 ? 1 : chk));
  }
}
mkdirSync(out, { recursive: true });
await sharp(Buffer.from(img), { raw: { width: side, height: side, channels: 3 } }).png().toFile(`${out}/own-layout.png`);
writeFileSync(`${out}/own-layout.json`, JSON.stringify({ pieces: L.pieces, drawn: L.old.length, flipped: L.flipped, ppm: L.ppm, report: L.report }));
console.log(`wrote ${out}/own-layout.png`);
