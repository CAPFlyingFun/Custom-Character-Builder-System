/**
 * OUR OWN SKIN'S WEIGHTS BY RULE, WRITTEN FOR ITS BODY FILE (`bodyFile.mts`).
 *
 *   npx tsx scripts/ownSkin/ruleWeights.mts --in <lay dir>     (writes <lay dir>/own-weights.bin)
 *
 * The sketches' stage (`stage.mts`) weighs our skin by rule on her skeleton (`weights.ts` `ownWeights`, each fine point its
 * corners' where it lies, her hips' evened: `bodyFine.ts`) -- the weights `posed.mts` measures it with, made for our own
 * rings and grids. Her weights carried to our points by the link are her two sheets' at her armpit (her arm's and her side's)
 * on points of ours that span the hollow between them: raised, her arm crumpled them (MEASURED in the room, T-POSE).
 *
 * Her skeleton has none of our toes' or our jaw's bones: their weights go to the bone they hang from, her toe's and her
 * head's (the room moves neither on its own). Each lay point: four bones (Uint16) then four weights (Float32), in the lay's
 * order; its header 'OWW1', the point count.
 */
import { writeFileSync } from 'node:fs';
import { IN, her, bind, oJ, oW } from './stage.mjs';

const n = oJ.length / 4, herCount = her.bind.length;
const root = (j: number) => { let k = j; while (k >= herCount) { const p = bind[k].parent; if (p == null || p < 0) throw new Error(`ruleWeights: bone ${bind[k].name} hangs from nothing`); k = p; } return k; };
const out = Buffer.alloc(8 + n * 24);
out.write('OWW1', 0, 'latin1'); out.writeUInt32LE(n, 4);
let folded = 0;
for (let i = 0; i < n; i++) {
  const sum = new Map<number, number>();
  for (let k = 0; k < 4; k++) { const w = oW[i * 4 + k]; if (!(w > 0)) continue; const j = root(oJ[i * 4 + k]); if (j !== oJ[i * 4 + k]) folded++; sum.set(j, (sum.get(j) ?? 0) + w); }
  const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), s = top.reduce((t, [, w]) => t + w, 0) || 1;
  for (let k = 0; k < 4; k++) {
    out.writeUInt16LE(top[k]?.[0] ?? 0, 8 + i * 24 + k * 2);
    out.writeFloatLE(top[k] ? top[k][1] / s : 0, 8 + i * 24 + 8 + k * 4);
  }
}
writeFileSync(`${IN}/own-weights.bin`, out);
console.log(`wrote ${IN}/own-weights.bin: ${n} points, ${herCount} of her bones; ${folded} weights of our toes' and jaw's bones given to the bone they hang from`);
