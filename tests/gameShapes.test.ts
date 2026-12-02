import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseGlb } from '../src/sarahlab/gameSkin/dressedFile';
import { gameShapeWeights } from '../src/sarahlab/gameSkin/gameShapes';
import { defaultBodyShape } from '../src/actor/bodyShape';

describe('the weights a game sets on her game skin', () => {
  it('are the room\'s at her 73% (MEASURED 2026-12-02: the dressed 9K exported from the room set these)', () => {
    const w = gameShapeWeights(73);
    expect(w.belly75).toBeCloseTo(0.8638, 3);
    expect(w.breastGrow).toBeCloseTo(0.4338, 3);
    expect(w.bellyUpper).toBeCloseTo(0.5793, 3);
    expect(w.breast100).toBe(0);
    for (const k of ['belly', 'belly25', 'belly30', 'belly50', 'belly60', 'belly150', 'belly200']) expect(Math.abs(w[k])).toBeLessThan(1e-9);
  });
  it('at her 0% are her 0% key alone, and at 200% her 200% key, her bust grown, her bump tilted its full 20 degrees', () => {
    const z = gameShapeWeights(0), t = gameShapeWeights(200);
    expect(z.belly).toBeCloseTo(1, 9); expect(z.breastGrow).toBe(0); expect(z.bellyTilt).toBe(0);
    expect(t.belly200).toBeCloseTo(1, 9); expect(t.breastGrow).toBeCloseTo(1, 9); expect(t.bellyTilt).toBeCloseTo(1, 9);
    expect(gameShapeWeights(150).bellyTilt).toBeCloseTo(0.5, 9);
  });
  it('take her bust\'s SIZE past what her belly gives as shape:breastGrowMore', () => {
    const big = gameShapeWeights(200, { ...defaultBodyShape(), breastSize: 100 });
    expect(big.breastGrow).toBe(1);
    expect(big['shape:breastGrowMore']).toBeGreaterThan(0.5);
    const small = gameShapeWeights(100, { ...defaultBodyShape(), breastSize: -100 });
    expect(small.breastGrow).toBeLessThan(0);
  });
  it('name only shapes her game skin has', () => {
    const { json } = parseGlb(new Uint8Array(readFileSync('public/models/game/sarah-game-8k.glb')));
    const names = new Set<string>(json.meshes[0].extras.targetNames);
    for (const k of Object.keys(gameShapeWeights(120))) expect(names.has(k), k).toBe(true);
  });
});
