/**
 * A GAME SKIN'S MORPHS HAVE NAMES (scripts/gameSkin/make.mts): a game sets her belly, her breasts and her nipples by
 * name. Every file's 44 names were '' until 2026-11-29 (a new target has none, and the file's targetNames are written
 * from its targets' names).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { FACE_TARGET_NAMES } from '../src/sarahlab/gameSkin/faceTargets';

const jsonOf = (p: string) => { const b = readFileSync(p), n = b.readUInt32LE(12); return JSON.parse(b.subarray(20, 20 + n).toString()); };

describe('the game skins\' morphs are named', () => {
  for (const who of ['sarah', 'male']) for (const size of ['8k', '20k']) it(`${who} ${size}`, () => {
    const j = jsonOf(`public/models/game/${who}-game-${size}.glb`), m = j.meshes[0], names: string[] = m.extras.targetNames;
    expect(names.length).toBe(m.primitives[0].targets.length);
    expect(names.every((n) => n.length > 0)).toBe(true);
    expect(new Set(names).size).toBe(names.length);
    expect(m.weights.length).toBe(names.length);
    expect(names).toContain(who === 'male' ? 'shape:belly' : 'shape:nipples');
    if (who === 'sarah') for (const n of ['belly', 'belly200', 'breast100', 'navelOut', 'shape:bellyWidth']) expect(names).toContain(n);
    // her face's 22 sliders (gameSkin/faceTargets.ts, 2026-12-01), each at 0 in the bare file
    for (const n of FACE_TARGET_NAMES) { expect(names).toContain(n); expect(m.weights[names.indexOf(n)]).toBe(0); }
  });
});
