import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { OWN_SKIN_CASES_BODY, OWN_SKIN_CASES_OUTFITS, SKIRT_CASES, pointsOf, skirtThroughTee, type BakeCase } from '../src/sarahlab/bakeCases';
import { BODY_CONTROLS } from '../src/actor/bodyShape';
import { POSES } from '../src/data/poses';
import { OUTFITS, outfitNamed } from '../src/sarahlab/sarahLabTool';

/** A skirt of `cols` columns and `rows` rows, a tube of radius `r` from `top` down 2 cm a row; a tee a tube of radius `tr` from 1.3 m down to `hem`. */
function tube(cols: number, rows: number, r: number, top: number): Float32Array {
  const x = new Float32Array(cols * rows * 3);
  for (let row = 0; row < rows; row++) for (let c = 0; c < cols; c++) { const t = (c / cols) * Math.PI * 2, p = (row * cols + c) * 3; x[p] = r * Math.cos(t); x[p + 1] = top - row * 0.02; x[p + 2] = r * Math.sin(t); }
  return x;
}
function tee(r: number, hem: number): Float32Array {
  const out: number[] = [];
  for (let y = 1.3; y >= hem - 1e-9; y -= 0.01) for (let k = 0; k < 180; k++) { const t = (k / 180) * Math.PI * 2; out.push(r * Math.cos(t), y, r * Math.sin(t)); }
  return Float32Array.from(out);
}

describe('the bake room\'s cases (Joshua, 2026-12-03: "a script in your DEV room that will automatically run each one after the other")', () => {
  it('name outfits the room has, each case its own id, and every case takes a picture', () => {
    const ids = new Set<string>();
    for (const c of SKIRT_CASES) {
      expect(ids.has(c.id), c.id).toBe(false); ids.add(c.id);
      if (c.outfit) expect(outfitNamed(c.outfit), c.outfit).toBeGreaterThanOrEqual(0);
      expect(c.views.length, c.id).toBeGreaterThan(0);
      if (c.belly !== undefined) { expect(c.belly).toBeGreaterThanOrEqual(0); expect(c.belly).toBeLessThanOrEqual(200); }
    }
    // the pencil and the tee over it are on the menu; the three others are run all the same (to see whether they can come back)
    expect(OUTFITS[outfitNamed('cloth tee over pencil skirt (under belly)')].skirt?.fit).toBe(0);
  });

  it('call only hooks the room has', () => {
    const room = readFileSync(path.join(process.cwd(), 'src/sarahlab/SarahLabScene.ts'), 'utf8');
    const used = new Set(['wearOutfitNamed', 'garmentWorn', 'crease', 'skirt', 'skirtTop', 'skirtPoints', 'teePoints', 'teeOverSkirt', 'bump', 'hold', 'animate', 'aim', 'frames', 'picture', 'stageShare']);
    for (const c of SKIRT_CASES) for (const [name] of c.set ?? []) used.add(name);
    for (const name of used) expect(room.includes(`        ${name}: (`), name).toBe(true);
  });

  it('read the points the hooks hand back', () => {
    const x = Float32Array.from([0.5, -1, 2.25]), b = new Uint8Array(x.buffer);
    let s = ''; for (const v of b) s += String.fromCharCode(v);
    expect(Array.from(pointsOf(btoa(s)))).toEqual([0.5, -1, 2.25]);
  });

  it('tell a skirt inside the tee from one that stands through it', () => {
    // a skirt 16 cm round her axis from 1.0 m down, a tee 17.5 cm round to 0.9 m: none of it outside
    const inside = skirtThroughTee(tube(72, 20, 0.16, 1.0), 72, 20, tee(0.175, 0.9), 0.003);
    expect(inside.underTee).toBeGreaterThan(0);
    expect(inside.outside).toBe(0);
    expect(inside.teeHemCm).toBeCloseTo(90, 0);
    expect(inside.skirtTopCm).toEqual([100, 100]);
    // the same skirt 19 cm round: through the tee by 12 mm (17.5 + 0.3 for the tee drawn out of where it is simulated)
    const through = skirtThroughTee(tube(72, 20, 0.19, 1.0), 72, 20, tee(0.175, 0.9), 0.003);
    expect(through.outside).toBe(through.underTee);
    expect(through.outsideMostMm).toBeCloseTo(12, 0);
    // under the tee's hem nothing is set against it
    const below = skirtThroughTee(tube(72, 5, 0.19, 0.85), 72, 5, tee(0.175, 0.9), 0.003);
    expect(below.underTee).toBe(0);
  });
});

describe('our skin beside her Meshy skin (the plan\'s Phase 0: every room feature on our body, each beside the same on hers)', () => {
  const all: readonly BakeCase[] = [...OWN_SKIN_CASES_BODY, ...OWN_SKIN_CASES_OUTFITS];
  const room = readFileSync(path.join(process.cwd(), 'src/sarahlab/SarahLabScene.ts'), 'utf8');

  it('each case its own id, on the female base model, an outfit the room has, a picture at least, a belly in range', () => {
    const ids = new Set<string>();
    for (const c of all) {
      expect(ids.has(c.id), c.id).toBe(false); ids.add(c.id);
      expect(c.body, c.id).toBe('female');
      if (c.outfit) expect(outfitNamed(c.outfit), c.outfit).toBeGreaterThanOrEqual(0);
      expect(c.views.length, c.id).toBeGreaterThan(0);
      expect(c.belly, c.id).toBeGreaterThanOrEqual(0); expect(c.belly, c.id).toBeLessThanOrEqual(200);
    }
    // a report small enough to share from a phone, as the hem lists are (some 90 pictures)
    for (const list of [OWN_SKIN_CASES_BODY, OWN_SKIN_CASES_OUTFITS]) {
      const pictures = list.reduce((n, c) => n + c.views.length * (typeof c.pose === 'object' && 'walk' in c.pose ? c.pose.walk.length : 1), 0);
      expect(pictures).toBeLessThanOrEqual(100);
    }
  });

  it('cover what the plan lists: seven poses, three bellies, nipples and navel at three settings, face, hands, feet, armpits, seat, X-RAY and seven outfits', () => {
    const poses = new Set(all.map((c) => (typeof c.pose === 'object' ? ('walk' in c.pose ? 'walk' : 'library') : c.pose === 'armsDown' ? 'stand' : c.pose === 'sitArmsDown' ? 'sit' : c.pose)));
    for (const p of ['stand', 'tpose', 'apart', 'squat', 'recline', 'sit', 'walk', 'library']) expect(poses.has(p as never), p).toBe(true);
    expect(new Set(all.map((c) => c.belly))).toEqual(new Set([0, 100, 200]));
    const controlled = (key: string) => all.filter((c) => c.set?.some(([n, k]) => n === 'bodyControl' && k === key)).map((c) => c.set!.find(([n]) => n === 'bodyControl')![2]);
    expect(controlled('nipples')).toEqual([0, 100, 200]);
    expect(controlled('navel')).toEqual([-100, 0, 100]);
    expect(all.some((c) => c.barefoot)).toBe(true);
    expect(all.some((c) => (c.xray ?? 0) > 0)).toBe(true);
    for (const o of ['bikini', 'painted tee + leggings', 'cloth crew tee + leggings', 'cloth tee over pencil skirt (under belly)', 'painted skinny jeans + crop tee']) expect(all.some((c) => c.outfit === o), o).toBe(true);
    expect(all.some((c) => c.set?.some(([n]) => n === 'accents'))).toBe(true);
    expect(all.some((c) => c.set?.some(([n]) => n === 'joggers'))).toBe(true);
    // her bare feet lay her skeleton: last, so a long laying holds up nothing else
    expect(OWN_SKIN_CASES_BODY[OWN_SKIN_CASES_BODY.length - 1].barefoot).toBe(true);
  });

  it('put back what they move: a body control to its own value, her face as she was, joggers off', () => {
    for (const c of all) for (const [name, ...args] of c.set ?? []) {
      if (name === 'bodyControl') {
        const back = c.after?.find(([n, k]) => n === 'bodyControl' && k === args[0]);
        expect(back, c.id).toBeDefined();
        expect(back![2], c.id).toBe(BODY_CONTROLS.find((s) => s.key === args[0])!.fallback);
      }
      if (name === 'joggers') expect(c.after?.some(([n, on]) => n === 'joggers' && on === false), c.id).toBe(true);
      if (name === 'face') {
        const back = c.after?.find(([n]) => n === 'face')?.[1] as Record<string, unknown> | undefined;
        expect(back, c.id).toBeDefined();
        for (const k of Object.keys(args[0] as object)) expect(back![k], `${c.id} ${k}`).toBe(k === 'mode' ? 'around' : 0);
      }
    }
  });

  it('name poses of the library, body controls and hooks the room has', () => {
    for (const c of all) if (typeof c.pose === 'object' && 'library' in c.pose) expect(POSES.some((p) => p.id === (c.pose as { library: string }).library), c.id).toBe(true);
    const keys = new Set(BODY_CONTROLS.map((s) => s.key));
    for (const c of all) for (const [name, key] of [...(c.set ?? []), ...(c.after ?? [])]) if (name === 'bodyControl') expect(keys.has(key as never), String(key)).toBe(true);
    const used = new Set(['library', 'skeletonDone']);
    for (const c of all) for (const [name] of [...(c.set ?? []), ...(c.after ?? [])]) used.add(name);
    for (const name of used) expect(room.includes(`        ${name}: (`), name).toBe(true);
    // her face held shut by hand, as the room's face hook takes it
    expect(room).toContain('if (set.shut !== undefined) faceMotion.shut = set.shut;');
  });

  it('the bake room runs them on the skin the page holds, says which in the check and on every picture, and opens the other', () => {
    const bake = readFileSync(path.join(process.cwd(), 'src/sarahlab/bakeRoom.ts'), 'utf8');
    expect(bake).toContain("casesCheck('Our skin · her body', OWN_SKIN_CASES_BODY, true)");
    expect(bake).toContain("casesCheck('Our skin · outfits', OWN_SKIN_CASES_OUTFITS, true)");
    expect(bake).toContain('herBody: skinName()');
    expect(bake).toContain('`${shotTag}${c.label}${also} · ${label}`');
    expect(bake).toContain('?bakeroom&herbody=${to}');
    // the X-RAY, her sneakers and the hooks `after` names are put back as each case ends
    expect(bake).toContain("if (c.xray !== undefined) sliderTo('sarahlab-xray', 0);");
    expect(bake).toContain('if (c.barefoot) sneakersTo(true);');
  });
});
