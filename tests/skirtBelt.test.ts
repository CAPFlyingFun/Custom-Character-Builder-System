/**
 * A SKIRT'S BELT (`skirt/skirtBelt.ts`; Joshua, 2026-12-03: "can we make the top part of the skirt more like a belt (like
 * in GDM) so it looks even all around at all belly sizes?"; "Thickness (min-0.1mm, max-1mm) Height (min-0.5mm, max-5mm)",
 * its height an inch, read in cm). On her own skin (the room's body file at its 0%, 100% and 200%), the pencil skirt as
 * cut: the band the same height all round at every size, over the skirt's top and outside the cloth under it, on her
 * over it and never in her, dipping under her belly in front; and its numbers as a save keeps them.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { COVERAGE_TEMPLATES } from '../src/sarahlab/paintTemplates';
import { hoopInside, limbSkin, lowFrame, lowSpec, type LowFrame } from '../src/sarahlab/bottomCut';
import { FACE_REST_OFFSET, FACE_REST_SCALE } from '../src/sarahlab/faceRig';
import { bodyInputOf } from '../src/sarahlab/garment/bodyInput';
import { dressForm } from '../src/sarahlab/garment/measure';
import { SKIRT_RECORD_VERSION, clampSkirt, draftSkirt, reachOf, readSkirtRecord, sameSkirt } from '../src/sarahlab/skirt/skirtDraft';
import { SKIRT_BELT, beltPointCount, beltPoints, beltThickOf, beltTriangles, beltWidthOf, draftBelt } from '../src/sarahlab/skirt/skirtBelt';
import { SKIRT_UNDER_BAND } from '../src/sarahlab/sarahLabTool';
import { loadHerBody, type HerBody } from './herBodyMap';

describe('its numbers', () => {
  it('an inch tall and half a millimetre thick by saying nothing; held to his ranges', () => {
    expect(beltWidthOf({})).toBeCloseTo(0.0254, 9); expect(beltThickOf({})).toBeCloseTo(0.0005, 9);
    expect(beltWidthOf({ beltWidth: 1 })).toBe(SKIRT_BELT.widthRange[1]); expect(beltWidthOf({ beltWidth: 0 })).toBe(SKIRT_BELT.widthRange[0]);
    expect(beltThickOf({ beltThick: 1 })).toBe(SKIRT_BELT.thickRange[1]); expect(beltThickOf({ beltThick: 0 })).toBe(SKIRT_BELT.thickRange[0]);
    expect(SKIRT_BELT.thickRange).toEqual([0.0001, 0.001]); expect(SKIRT_BELT.widthRange).toEqual([0.005, 0.05]);
  });

  it('a skirt that says nothing of its belt is the skirt it was; one that does keeps it, and a save reads it back', () => {
    const plain = clampSkirt({ top: 'under', length: 0.54, flare: 0, fit: 0 });
    expect('beltWidth' in plain).toBe(false); expect('beltThick' in plain).toBe(false);
    const own = clampSkirt({ ...plain, beltWidth: 0.0254, beltThick: 0.0005 });
    expect('beltWidth' in own).toBe(false); expect(sameSkirt(plain, own)).toBe(true);
    const wide = clampSkirt({ ...plain, beltWidth: 0.04, beltThick: 0.001 });
    expect(wide.beltWidth).toBeCloseTo(0.04, 9); expect(wide.beltThick).toBeCloseTo(0.001, 9);
    expect(sameSkirt(plain, wide)).toBe(false);
    const back = readSkirtRecord(JSON.parse(JSON.stringify({ version: SKIRT_RECORD_VERSION, settings: wide })));
    expect(back && sameSkirt(back.settings, wide)).toBe(true);
  });

  it('its band: points and triangles agree, and its faces face out of it', () => {
    const C = 8, L = 3, n = beltPointCount(C, L), tris = beltTriangles(C, L);
    expect(Math.max(...tris)).toBe(n - 1);
    // a band round a post: radius 0.1 inside, its lines 1 cm apart, facing out from its axis
    const inside = new Float32Array(L * C * 3), out = new Float32Array(C * 3);
    for (let k = 0; k < L; k++) for (let c = 0; c < C; c++) { const a = (c / C) * Math.PI * 2, i = (k * C + c) * 3; inside[i] = Math.sin(a) * 0.1; inside[i + 1] = 1 - k * 0.01; inside[i + 2] = Math.cos(a) * 0.1; out[c * 3] = Math.sin(a); out[c * 3 + 2] = Math.cos(a); }
    const P = beltPoints(inside, out, C, L, 0.002, new Float32Array(n * 3));
    // the outside face's triangles face out, the inside's in, its top edge up, its bottom edge down
    const faces = { out: 0, in: 0, up: 0, down: 0 };
    for (let t = 0; t < tris.length; t += 3) {
      const a = tris[t] * 3, b = tris[t + 1] * 3, c = tris[t + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, mx = (P[a] + P[b] + P[c]) / 3, mz = (P[a + 2] + P[b + 2] + P[c + 2]) / 3;
      const radial = nx * mx + nz * mz;
      if (Math.abs(ny) > Math.hypot(nx, nz)) { if (ny > 0) faces.up++; else faces.down++; } else if (radial > 0) faces.out++; else faces.in++;
    }
    expect(faces).toEqual({ out: (L - 1) * C * 2, in: (L - 1) * C * 2, up: C * 2, down: C * 2 });
  });
});

describe('on her own skin, the pencil skirt as cut, at her body file\'s 0%, 100% and 200% bellies', () => {
  let her: HerBody, frame: LowFrame, limb: Float32Array;
  const sizes = { none: { belly: 1 }, full: {}, twice: { belly200: 1 } } as const;
  beforeAll(async () => {
    her = await loadHerBody(); limb = limbSkin(her.map);
    frame = lowFrame({ unitsPerMetre: her.unitsPerMetre, facing: her.map.facing, joints: her.map.joints!, skin: { rest: her.rest, limb, index: her.index } });
  }, 120_000);

  it('the same height all round at every size, over the skirt\'s top, outside the cloth under it, on her and never in her over it', () => {
    const out: Record<string, unknown> = {};
    for (const size of ['none', 'full', 'twice'] as const) {
      const input = bodyInputOf(her.mesh, sizes[size]), P = input.positions, places = new Float32Array(P.length);
      for (let i = 0; i < P.length; i++) places[i] = (P[i] - FACE_REST_OFFSET[i % 3]) / FACE_REST_SCALE;
      const spec = lowSpec(COVERAGE_TEMPLATES.find((t) => t.id === SKIRT_UNDER_BAND)!.params, frame), inside = hoopInside(frame, spec, limb, places)!;
      const d = draftSkirt(input, clampSkirt({ top: 'under', length: 0.54, flare: 0, fit: 0 }), inside), b = draftBelt(input, d, SKIRT_BELT.width), C = d.columns, L = b.lines;
      const [cx, cz] = d.axis, at = (k: number, c: number, j: number) => b.rest[(k * C + c) * 3 + j], r = (k: number, c: number) => Math.hypot(at(k, c, 0) - cx, at(k, c, 2) - cz);
      // (her outline where the belt is, as the belt reads it)
      const form = dressForm(input, Math.min(...d.ringY) - 0.05, Math.max(...d.ringY) + 0.05, 0.005);
      const reach = (c: number, y: number) => { const f = (y - form.y0) / form.step, i = Math.floor(f), h0 = form.hulls[i], h1 = form.hulls[i + 1]; const a = (c / C) * Math.PI * 2, p = h0 && h0.length >= 6 ? reachOf(h0, cx, cz, a) : 0, q = h1 && h1.length >= 6 ? reachOf(h1, cx, cz, a) : p; return p + (f - i) * (q - p); };
      let tallest = 0, shortest = Infinity, inHer = 0, insideCloth = 0;
      for (let c = 0; c < C; c++) {
        const h = at(0, c, 1) - at(L - 1, c, 1);
        tallest = Math.max(tallest, h); shortest = Math.min(shortest, h);
        // its top never more than `lift` over the skirt's top, its bottom under it by `tuck` at the least
        expect(b.lift[c], `${size} col ${c}`).toBeLessThanOrEqual(SKIRT_BELT.lift + 1e-9);
        expect(at(L - 1, c, 1), `${size} col ${c}`).toBeLessThanOrEqual(d.ringY[c] - SKIRT_BELT.tuck + 1e-6);
        for (let k = 0; k < L; k++) if (r(k, c) < reach(c, at(k, c, 1)) + SKIRT_BELT.standOff - 0.002) inHer++;
        // at and under the skirt's top: outside the cloth's top
        const ringR = Math.hypot(d.rest[c * 3] - cx, d.rest[c * 3 + 2] - cz);
        if (r(b.ringLine, c) < ringR + SKIRT_BELT.gap - 1e-6) insideCloth++;
      }
      expect(tallest - shortest, size).toBeLessThan(1e-6);
      expect(tallest, size).toBeCloseTo(SKIRT_BELT.width, 6);
      expect(inHer, size).toBe(0); expect(insideCloth, size).toBe(0);
      const q = C / 4;
      out[size] = { liftFront: +(b.lift[0] * 100).toFixed(2), liftSide: +(b.lift[q] * 100).toFixed(2), liftBack: +(b.lift[2 * q] * 100).toFixed(2) };
      // behind her and at her sides it reaches its whole `lift` over the skirt's top (over her underwear's edge)
      // behind her it reaches its whole `lift` over the skirt's top (over her underwear's edge), and at her sides all but
      // under her biggest belly, whose flanks stand out over the ring there (MEASURED: 0.9 cm at her body file's 200%)
      expect(b.lift[2 * q], size).toBeCloseTo(SKIRT_BELT.lift, 6);
      if (size !== 'twice') expect(b.lift[q], size).toBeGreaterThan(SKIRT_BELT.lift - 0.004); else expect(b.lift[q], size).toBeGreaterThan(0.005);
    }
    // under her biggest belly its front dips under her bump: lifted less there than with none
    const o = out as Record<string, { liftFront: number }>;
    expect(o.twice.liftFront).toBeLessThan(o.none.liftFront);
    expect(o.none.liftFront).toBeCloseTo(SKIRT_BELT.lift * 100, 6);
    console.log('belt lift (cm over the skirt\'s top):', JSON.stringify(out));
  });
});
