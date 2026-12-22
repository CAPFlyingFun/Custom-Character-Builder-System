/**
 * Her legs' gap as the room lays it (`src/sarahlab/legGap.ts`): worked out on her as the room draws her at 0%
 * (`scripts/data/sarah-v2-shaped-0.bin`, her mesh's units, MEASURED from the room) and written to
 * `public/models/sarah-v2-leg-gap.bin`. Run again after her 0% shape is measured again.
 *   npx tsx scripts/legGap.mts [--out <file>]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { loadPosable } from './preview/pose.mjs';
import { encodeLegGap, legGapField, legGapsAcross, LEG_GAP_PATH } from '../src/sarahlab/legGap';

const argOut = process.argv.indexOf('--out'), out = argOut > 0 ? process.argv[argOut + 1] : `public/${LEG_GAP_PATH}`;
const her: any = await loadPosable('female');
const raw = readFileSync('scripts/data/sarah-v2-shaped-0.bin'), m = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
// her mesh's units to her rest metres (as `scripts/ownSkin/stage.mts` reads this file)
const pos = new Float32Array(m.length);
for (let i = 0; i < m.length; i += 3) { pos[i] = 0.89974678 * m[i]; pos[i + 1] = 0.89974678 * m[i + 1] + 0.8002533; pos[i + 2] = 0.89974678 * m[i + 2] - 0.0340415; }
const t0 = Date.now(), f = legGapField(pos, her.index);
const after = Float32Array.from(pos); for (let k = 0; k < f.index.length; k++) after[f.index[k] * 3] += f.move[k * 3];
let most = 0; for (let k = 0; k < f.index.length; k++) most = Math.max(most, Math.abs(f.move[k * 3]));
const zs = [0, -0.03, -0.06], dys = [-0.01, -0.03, -0.06], a = legGapsAcross(pos, her.index, zs, dys), b = legGapsAcross(after, her.index, zs, dys);
console.log(`${f.index.length} points moved, ${(most * 1000).toFixed(1)} mm at the most, in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
zs.forEach((z, k) => console.log(`z ${(z * 100).toFixed(0)} cm: her gap 1 / 3 / 6 cm under its top ${a.gap[k].map((g) => (g * 100).toFixed(1)).join(' / ')} -> ${b.gap[k].map((g) => (g * 100).toFixed(1)).join(' / ')} cm`));
writeFileSync(out, encodeLegGap(f));
console.log(`wrote ${out}`);
