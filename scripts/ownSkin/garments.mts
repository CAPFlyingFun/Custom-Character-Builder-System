/**
 * GARMENTS ON OUR OWN SKIN, BY THEIR EDGES ON ITS GRID (`src/sarahlab/ownSkin/garment.ts`), POSED: each pixel of our trunk
 * covered or not by where it lies on the grid, read inside its own triangle; her skin's colour where it is bare (her
 * picture read where each of our points lies on her). Her own skin drawn for what ours is not (her arms, legs and head).
 *
 *   npx tsx scripts/ownSkin/garments.mts [--only <name,name>] [--bump 0,200] [--size 260] [--out <dir>]
 */
import { beside, draw, savePng, stacked } from '../preview/raster.mjs';
import { loadBody } from '../preview/body.mjs';
import { vertexNormals } from '../../src/sarahlab/gameSkin/link';
import { OWN_GARMENTS, detailShares, edgeCurve, garmentCover, garmentKeep, gridPlaces, type OwnGarment } from '../../src/sarahlab/ownSkin/garment';
import { OWN_PART } from '../../src/sarahlab/ownSkin/template';
import { BUMPS, OUT, SIZE, SPECS, floor, herLessIndex, herMesh, laid, option, own, posedBoth, stool, template, tris, type V } from './stage.mjs';

const body = await loadBody({ picture: true });
const places = gridPlaces(own, tris);

// her skin's colour at each of our points (her picture where it lies on her)
const skin = new Float32Array(template.count * 3);
for (let v = 0; v < template.count; v++) {
  const t = laid.tri[v]; if (t < 0) { skin.set([0.86, 0.68, 0.6], v * 3); continue; }
  const c = [body.index[t * 3], body.index[t * 3 + 1], body.index[t * 3 + 2]], w = [laid.bary[v * 3], laid.bary[v * 3 + 1], laid.bary[v * 3 + 2]];
  let u = 0, vv = 0; for (let k = 0; k < 3; k++) { u += w[k] * body.uv[c[k] * 2]; vv += w[k] * body.uv[c[k] * 2 + 1]; }
  const tx = body.skin!.texel(u, vv); skin.set([tx[0], tx[1], tx[2]], v * 3);
}

function dressed(pts: Float32Array, g: OwnGarment) {
  const cover = garmentCover(g, own);
  return {
    pos: pts, index: tris, nrm: vertexNormals(pts, tris),
    shade: (f: { tri: number; b0: number; b1: number; b2: number; light: number; at: (a: ArrayLike<number>, n: number) => number[] }) => {
      const k = f.tri * 3, around = f.b0 * places.around[k] + f.b1 * places.around[k + 1] + f.b2 * places.around[k + 2];
      const along = f.b0 * places.along[k] + f.b1 * places.along[k + 1] + f.b2 * places.along[k + 2];
      const c = cover({ part: places.part[f.tri], around, along }) ? g.colour : (f.at(skin, 3) as unknown as readonly number[]);
      return [c[0] * f.light, c[1] * f.light, c[2] * f.light];
    },
  };
}

const VIEWS: { pose: string; yaw: number; pitch: number }[] = [
  { pose: 'stand', yaw: 0, pitch: 5 }, { pose: 'stand', yaw: 60, pitch: 5 }, { pose: 'stand', yaw: 180, pitch: 5 },
  { pose: 'tpose', yaw: 35, pitch: 5 }, { pose: 'seated', yaw: 30, pitch: 10 }, { pose: 'squat', yaw: 160, pitch: 15 },
];
const only = option('only', '').split(',').filter(Boolean);
const posed = new Map<string, ReturnType<typeof posedBoth>>(), posedRows: ReturnType<typeof beside>[] = [];
// (her navel and nipples under a garment as much of them as shows through it: `detailShares`)
const at = (pose: string, bump: number, g?: OwnGarment) => {
  const key = `${pose}@${bump}@${g?.name ?? ''}`;
  if (!posed.has(key)) posed.set(key, posedBoth(SPECS.find((s) => s.id === pose)!.spec, bump, g ? detailShares(g, template) : undefined));
  return posed.get(key)!;
};
if (process.argv.includes('--chart')) {
  // the trunk's chart, as the builder is to show it: her front's middle in the middle, her left to the right of it, her
  // back's middle at both sides; ring 0 at the bottom; each garment's cover, its arm holes, a line each ring and each 4
  // columns, and its handles (her left drawn, her right mirrored)
  const W = 720, H = 380, pad = 10, R = template.plan.rows - 1, N = template.plan.columns;
  const xOf = (deg: number) => pad + ((((deg + 180) % 360) + 360) % 360) / 360 * (W - 2 * pad), yOf = (ring: number) => H - pad - (ring / R) * (H - 2 * pad);
  const [ra0, ra1] = template.plan.armRows, half = (template.plan.armColumns / 2) * (360 / N);
  const pics = [];
  for (const g of OWN_GARMENTS) {
    if (only.length && !only.includes(g.name)) continue;
    const cover = garmentCover(g, own), rgb = new Uint8ClampedArray(W * H * 3);
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const deg = ((px - pad) / (W - 2 * pad)) * 360 - 180, ring = (H - pad - py) / (H - 2 * pad) * R, o = (py * W + px) * 3;
      let c: readonly number[] = [0.93, 0.93, 0.94];
      if (ring >= 0 && ring <= R) {
        const d = ((deg % 360) + 360) % 360, hole = ring > ra0 && ring < ra1 && (Math.abs(d - 90) < half || Math.abs(d - 270) < half);
        if (hole) c = [0.55, 0.56, 0.58];
        else {
          c = cover({ part: OWN_PART.trunk, around: d, along: ring }) ? g.colour.map((x) => 0.25 + 0.75 * x) : [0.98, 0.9, 0.84];
          const nearRing = Math.abs(ring - Math.round(ring)) * (H - 2 * pad) / R < 0.5, nearCol = Math.abs(((d * N) / 360) % 4) < 0.08;
          if (nearRing || nearCol) c = c.map((x) => x * 0.82);
        }
      }
      rgb[o] = c[0] * 255; rgb[o + 1] = c[1] * 255; rgb[o + 2] = c[2] * 255;
    }
    const dot = (deg: number, ring: number, col: readonly number[]) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { if (dx * dx + dy * dy > 16) continue; const x = Math.round(xOf(deg)) + dx, y = Math.round(yOf(ring)) + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue; const o = (y * W + x) * 3; rgb[o] = col[0] * 255; rgb[o + 1] = col[1] * 255; rgb[o + 2] = col[2] * 255; } };
    for (const h of g.top) { dot(h.deg, h.ring, [1, 0.75, 0]); if (h.deg > 0 && h.deg < 180) dot(360 - h.deg, h.ring, [0.75, 0.6, 0.3]); }
    for (const h of g.bottom) { dot(h.deg, h.ring, [0, 0.7, 1]); if (h.deg > 0 && h.deg < 180) dot(360 - h.deg, h.ring, [0.3, 0.55, 0.75]); }
    void edgeCurve;
    pics.push({ width: W, height: H, rgb });
  }
  await savePng(`${OUT}/own-garment-charts.png`, stacked(pics));
  console.log(`-> ${OUT}/own-garment-charts.png`);
  process.exit(0);
}
if (process.argv.includes('--close')) {
  // close on her back's middle and on edges: the tank from behind, the sports bra and the swimsuit from her front
  const shots: { g: string; pose: string; yaw: number; pitch: number; centre: V; span: number }[] = [
    { g: 'tank top', pose: 'stand', yaw: 180, pitch: 5, centre: [0, 1.2, 0], span: 0.45 },
    { g: 'sports bra', pose: 'stand', yaw: 20, pitch: 5, centre: [0, 1.27, 0], span: 0.4 },
    { g: 'swimsuit', pose: 'stand', yaw: 40, pitch: -10, centre: [0, 0.95, 0], span: 0.45 },
    { g: 'crop tee', pose: 'tpose', yaw: 35, pitch: -15, centre: [0.12, 1.28, 0], span: 0.4 },
  ];
  for (const bump of BUMPS) {
    const pics = [];
    for (const s of shots) {
      const g = OWN_GARMENTS.find((q) => q.name === s.g)!, x = at(s.pose, bump, g);
      const herToo = !process.argv.includes('--ours'), meshes = herToo ? [herMesh(x.her, herLessIndex), dressed(x.own, g), floor] : [dressed(x.own, g), floor];
      pics.push(draw({ width: SIZE, height: SIZE, yaw: s.yaw, pitch: s.pitch, centre: s.centre, span: s.span, meshes: meshes as never }));
    }
    posedRows.push(beside(pics));
  }
  await savePng(`${OUT}/own-garment-close.png`, stacked(posedRows));
  console.log(`-> ${OUT}/own-garment-close.png`);
  process.exit(0);
}
for (const g of OWN_GARMENTS) {
  if (only.length && !only.includes(g.name)) continue;
  const rows = [];
  for (const bump of BUMPS) {
    const pics = [];
    for (const view of VIEWS) {
      const x = at(view.pose, bump, g);
      let top = 0; for (let i = 1; i < x.her.length; i += 3) top = Math.max(top, x.her[i]);
      const span = Math.max(1.0, top + 0.12), centre: V = [0, span / 2 - 0.04, 0];
      const extra = x.support === 'seat' ? [stool(x)] : [];
      pics.push(draw({ width: SIZE, height: SIZE, yaw: view.yaw, pitch: view.pitch, centre, span, meshes: [herMesh(x.her, herLessIndex), dressed(x.own, g), floor, ...extra] as never }));
    }
    rows.push(beside(pics));
  }
  const keep = garmentKeep(g);
  console.log(`${g.name} (${g.fabric ?? 'athleticKnit'}): her nipples ${Math.round(keep.nipple * 100)}%, navel ${Math.round(keep.navel * 100)}% through it`);
  const file = `${OUT}/own-garment-${g.name.replace(/\s+/g, '-')}.png`;
  await savePng(file, stacked(rows));
  console.log(`-> ${file}`);
}
