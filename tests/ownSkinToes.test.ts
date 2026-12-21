/**
 * OUR OWN SKIN'S TOES (in progress, OWN_TOES=1 in `scripts/ownSkin/trunk.mts`): her toes found on her body file and cut apart
 * (`toes.ts`, `scripts/ownSkin/herToes.mts`), the fine points of her toes' template told to their toe (`anchors.ts` `toeDigit`),
 * and each toe's own two bones (`toeBones.ts`).
 */
import { describe, expect, it } from 'vitest';
import { loadBody } from '../scripts/preview/body.mjs';
import { herDrawnToes } from '../scripts/ownSkin/herToes.mjs';
import { findToes, toeFrame, type HerToes, type V3 } from '../src/sarahlab/ownSkin/toes';
import { OWN_TOE_BONES, ownToeBones, toeJoints } from '../src/sarahlab/ownSkin/toeBones';
import { OWN_TOES, toeBand, toeDigit } from '../src/sarahlab/ownSkin/anchors';
import { FOOT_FINE, OWN_PART, TOE_PLAN, TRUNK_PLAN, trunkTemplate } from '../src/sarahlab/ownSkin/template';

describe('our own skin: her toes', async () => {
  const b = await loadBody({ picture: false });
  const joints = { toesL: b.joint('Bone_011') as V3, toesR: b.joint('Bone_006') as V3, ankleL: b.joint('Bone_012') as V3, ankleR: b.joint('Bone_007') as V3 };
  const left = findToes(b.rest, b.index, toeFrame(joints.toesL, joints.ankleL, 1));

  it('finds five toes on each foot, her big toe the longest, and each toe its own up to its tip', () => {
    const right = findToes(b.rest, b.index, toeFrame(joints.toesR, joints.ankleR, -1));
    for (const f of [left, right]) {
      expect(f.toes.length).toBe(5);
      const A = (p: readonly number[]) => (p[0] - f.frame.origin[0]) * f.frame.way[0] + (p[2] - f.frame.origin[2]) * f.frame.way[2];
      const tips = f.toes.map((t) => A(t.tip));
      for (let k = 1; k < 5; k++) expect(tips[k]).toBeLessThan(tips[0]);
      // (the end of her second toe's tip, past where its slices begin, is its own, not her big toe's: a tab of it was her big toe's
      // and was cut off it -- pictured)
      const t = f.toes[1];
      let own = 0, big = 0;
      for (let i = 0; i < b.rest.length / 3; i++) {
        const p = [b.rest[i * 3], b.rest[i * 3 + 1], b.rest[i * 3 + 2]]; if (Math.hypot(p[0] - t.tip[0], p[1] - t.tip[1], p[2] - t.tip[2]) > 0.003 || A(p) < tips[1] - 0.002) continue;
        const o = f.ownerAt(p); if (o === 1) own++; else if (o === 0) big++;
      }
      expect(big).toBeLessThanOrEqual(1); expect(own).toBeGreaterThan(10);
    }
  });

  it('finds each two toes\' web further toward her heel the nearer her big toe: her third and fourth toes\' not past the groove on top of her foot', () => {
    // (at a bridge of 0.8 of the thinner toe their web was 4 mm along on her left and 8 on her right, behind her fourth and fifth
    // toes' -- her fourth toe cut from her foot 10 mm deeper than the groove on top of it ends; MEASURED 2026-12-21)
    const right = findToes(b.rest, b.index, toeFrame(joints.toesR, joints.ankleR, -1));
    for (const f of [left, right]) {
      for (let k = 1; k < 4; k++) expect(f.webs[k]).toBeLessThan(f.webs[k - 1]);
      expect(f.webs[2]).toBeGreaterThan(0.012);
    }
  });

  it('cuts them apart with no edge left open, and keeps each closed side on its own side of its partings', () => {
    const d = herDrawnToes(b.rest, b.index, b.limb, joints, b.normal);
    expect(d.split.open).toBe(0); expect(d.split.cut).toBeGreaterThan(1000);
    // each closing point of a toe no further across her foot than its partings from its neighbours allow
    let past = 0, n = 0;
    for (let i = b.rest.length / 3; i < d.pos.length / 3; i++) {
      const t = d.toe[i]; if (t < 0 || t >= 5) continue;
      const p = [d.pos[i * 3], d.pos[i * 3 + 1], d.pos[i * 3 + 2]], room = left.roomAt(t, p), F = left.frame;
      const c = (p[0] - F.origin[0]) * F.across[0] + (p[2] - F.origin[2]) * F.across[2];
      n++; if (c < room.lo - 0.001 || c > room.hi + 0.001) past++;
    }
    expect(n).toBeGreaterThan(1000); expect(past / n).toBeLessThan(0.02);
  });
});

describe('our own skin: her toes in the template', () => {
  const t = trunkTemplate({ ...TRUNK_PLAN, footFine: FOOT_FINE, toes: TOE_PLAN }), dg = toeDigit(t, TOE_PLAN.web), R = t.refined!;
  it('tells a fine point its toe by its coarse quad: a toe, the forefoot (-1) or the web between two (-2)', () => {
    const seen = new Map<number, number>();
    for (let v = 0; v < t.count; v++) { if (t.part[v] !== OWN_PART.toesL || R.a[v] < 0) continue; const d = dg(v); seen.set(d, (seen.get(d) ?? 0) + 1); }
    for (const d of [-2, -1, 0, 1, 2, 3, 4]) expect(seen.get(d) ?? 0, `digit ${d}`).toBeGreaterThan(0);
    // a tube's own quads are all their toe's
    for (let v = 0; v < t.count; v++) {
      if (t.part[v] !== OWN_PART.toesL || R.a[v] < 0) continue;
      const cs = [R.a[v], R.b[v], R.c[v], R.d[v]].map((c) => t.col[c]);
      if (cs.every((c) => c >= 30 && c < 44)) expect(dg(v)).toBe(0);
      if (cs.every((c) => c >= 56 && c < 60)) expect(dg(v)).toBe(4);
    }
  });
  it('cuts her little toe in threes along it, every other toe as before', () => {
    expect(TOE_PLAN.fine?.little).toBe(3);
  });
  it('gives each point of a toe\'s root (between her forefoot\'s last ring and the web ring) its share of the way to the web ring', () => {
    // (laid on her skin as she is toward her forefoot and as her toes are cut toward the web ring: `layFine`'s `band`)
    expect(OWN_TOES.band).toBe(true); expect(OWN_TOES.lift.on).toBe(true); expect(OWN_TOES.lift.deep).toBeLessThan(0.001);
    const band = toeBand(t, TOE_PLAN.web); let n = 0; const byDigit = new Map<number, number>();
    for (let v = 0; v < t.count; v++) {
      const s = band(v); if (t.part[v] === OWN_PART.toesR) continue; if (t.part[v] !== OWN_PART.toesL || R.a[v] < 0) { expect(s).toBe(-1); continue; }
      const rs = [R.a[v], R.b[v], R.c[v], R.d[v]].map((c) => t.ring[c]);
      if (!(rs.includes(TOE_PLAN.web) && rs.includes(TOE_PLAN.web - 1))) { expect(s).toBe(-1); continue; }
      expect(s).toBeGreaterThanOrEqual(0); expect(s).toBeLessThanOrEqual(1); n++; byDigit.set(dg(v), (byDigit.get(dg(v)) ?? 0) + 1);
    }
    // every toe's root and the forefoot's quads over each cleft's top
    expect(n).toBeGreaterThan(1000); for (const d of [-1, 0, 1, 2, 3, 4]) expect(byDigit.get(d) ?? 0, `digit ${d}`).toBeGreaterThan(0);
  });
  it('cuts the ring of her forefoot up to the web ring as her toes are round them: no band of threes at her toes\' roots', () => {
    // each fine point on the web ring (its coarse quad's corners all on it, or on its edge) -- the web ring as her toes cut it
    // round them: 9 to each of its 30 coarse columns' edges
    const F = TOE_PLAN.fine!; expect(F.rootAlong).toBeGreaterThan(1);
    let onWeb = 0;
    for (let v = 0; v < t.count; v++) {
      if (t.part[v] !== OWN_PART.toesL || R.a[v] < 0) continue;
      const cs = [R.a[v], R.b[v], R.c[v], R.d[v]], rs = cs.map((c) => t.ring[c]);
      // (a point on a forefoot quad's web-ring side: its quad's rings web - 1 and web, the point at the web ring's end of it)
      if (rs.filter((r) => r === TOE_PLAN.web).length === 2 && rs.filter((r) => r === TOE_PLAN.web - 1).length === 2 && t.ring[v] === TOE_PLAN.web) {
        const k = [R.a[v], R.b[v], R.c[v], R.d[v]].findIndex((c) => t.ring[c] === TOE_PLAN.web - 1);
        if (k >= 0 && ((k < 2 && R.v[v] === 1) || (k >= 2 && R.v[v] === 0))) onWeb++;
      }
    }
    expect(onWeb).toBe(30 * (F.toe - 1));
  });
});

describe('our own skin: her toes\' bones', () => {
  // a stand-in foot: five toes straight along +z from z = 0.02 to their tips, level, 2 cm apart, each's web at 0.03
  const frame = { origin: [0, 0.03, 0] as V3, way: [0, 0, 1] as V3, across: [1, 0, 0] as V3, side: 1 };
  const tips = [0.09, 0.075, 0.065, 0.055, 0.04];
  const foot: HerToes = {
    frame: frame as never,
    toes: tips.map((tip, k) => ({ tip: [k * 0.02, 0.02, tip] as V3, line: [[k * 0.02, 0.02, 0.022], [k * 0.02, 0.02, tip - 0.003], [k * 0.02, 0.02, tip]] as V3[], root: 0.03, width: 0.015, thick: 0.02 })) as never,
    webs: [0.03, 0.03, 0.03, 0.03], ownerAt: () => -1, roomAt: () => ({ lo: -Infinity, hi: Infinity }),
  };
  const J = toeJoints(foot, 0.25);
  it('puts each toe\'s root behind its tip by its share of her foot, and its middle joint between, past its web', () => {
    J.forEach((j, k) => {
      expect(tips[k] - j.root[2]).toBeCloseTo(OWN_TOE_BONES.root[k] * 0.25, 6);
      expect(j.middle[2]).toBeGreaterThan(j.root[2]); expect(j.middle[2]).toBeLessThan(tips[k]);
      // (no further from its tip than `free` of its length past its web)
      expect(tips[k] - j.middle[2]).toBeLessThanOrEqual(OWN_TOE_BONES.free * (tips[k] - 0.03) + 1e-9);
    });
  });
  it('bends each toe under her foot the positive way', () => {
    for (const j of J) {
      // a small turn about the axis: the tip's move is axis x (tip - root), and it goes down
      const r = [j.tip[0] - j.root[0], j.tip[1] - j.root[1], j.tip[2] - j.root[2]], a = j.axis;
      expect(a[2] * r[0] - a[0] * r[2]).toBeLessThan(0);
    }
  });
  it('numbers them after her rig\'s, each root a child of her toe bone and each middle joint of its root', () => {
    const { bones, root, middle } = ownToeBones([J, J], [11, 6], 68);
    expect(bones.length).toBe(20);
    expect(root[0]).toEqual([68, 69, 70, 71, 72]); expect(middle[0]).toEqual([73, 74, 75, 76, 77]); expect(root[1][0]).toBe(78);
    root[0].forEach((r) => expect(bones[r - 68].parent).toBe(11)); root[1].forEach((r) => expect(bones[r - 68].parent).toBe(6));
    middle[0].forEach((m, k) => expect(bones[m - 68].parent).toBe(root[0][k]));
  });
});
