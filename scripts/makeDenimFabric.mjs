// THE DENIM FAMILY'S TWO ATLASES (Joshua, 2026-12-16: "blue jeans (skin tight/loose)"; of the shared clothes, painted
// skinny jeans first). A 3/1 right-hand twill, drawn thread by thread: an indigo (or dyed) WARP running down the leg over
// three rows of an undyed WEFT and under one, so the warp's colour is the face and the weft shows as the diagonal twill
// line; each warp yarn its own shade (ring-dyed yarn is uneven) with lighter SLUBS along it, the whole swatch mottled a
// little. Every noise repeats with the swatch, so it tiles. Laid out as the pack's atlases are: the plain one a 4 x 4 grid
// of its sixteen shades, the trim one sixteen strips top to bottom (the same cloth, its middle band read as an edging).
//   node scripts/makeDenimFabric.mjs        (prints each swatch's mean colour for `SWATCH_HEX.denim`)
// GAME TUNING: the shades, by eye; the thread counts are a denim's (some 25 warp ends a centimetre at its 4 cm tile).
import sharp from 'sharp';

const SIZE = 1536, CELL = SIZE / 4, STRIP = SIZE / 16;
/** Warp ends and weft picks across one swatch (integers: the twill repeats with it). */
const WARP = 100, WEFT = 84;
/** How much of the weft's own colour a weft speck shows between the warp floats (GAME TUNING: at 1, a carbon-fibre check). */
const WEFT_SHOWS = 0.55;
/** [name, warp, weft, slub (how much lighter a slub is), mottle] -- in `fabricLibrary.ts` `DENIM_COLOURS`' order. */
const SHADES = [
  ['White', '#ecebe6', '#f7f6f2', 0.1, 0.03],
  ['Bleached', '#a6bdd8', '#eceff1', 0.3, 0.06],
  ['Light wash', '#7798c2', '#e2e6e9', 0.32, 0.06],
  ['Mid wash', '#466797', '#d6dbe1', 0.28, 0.05],
  ['Dark wash', '#283f6c', '#c4cad3', 0.2, 0.04],
  ['Raw indigo', '#182343', '#aeb3be', 0.12, 0.03],
  ['Black', '#16161b', '#3c3c43', 0.12, 0.03],
  ['Washed black', '#3a3b41', '#a3a3a8', 0.25, 0.05],
  ['Grey', '#77787e', '#d8d8da', 0.18, 0.04],
  ['Ecru', '#dccfb6', '#eee6d5', 0.1, 0.03],
  ['Stone', '#b7a78a', '#ded4c1', 0.12, 0.04],
  ['Khaki', '#978760', '#cfc4a5', 0.12, 0.04],
  ['Olive', '#535a34', '#a6a78d', 0.14, 0.04],
  ['Brown', '#5a3d2a', '#aa9681', 0.14, 0.04],
  ['Rust', '#984826', '#d4bba7', 0.16, 0.04],
  ['Burgundy', '#5b1a26', '#baa3a7', 0.14, 0.04],
];
const rgb = (hex) => [0, 2, 4].map((k) => parseInt(hex.slice(1 + k, 3 + k), 16));

// (a seeded hash, and value noise that repeats every `period` cells: what tiles)
const hash = (a, b, s) => { let h = (a * 374761393 + b * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (t) => t * t * (3 - 2 * t);
function noise(x, y, period, seed) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(x - xi), fy = smooth(y - yi), w = (k) => ((k % period) + period) % period;
  const a = hash(w(xi), w(yi), seed), b = hash(w(xi + 1), w(yi), seed), c = hash(w(xi), w(yi + 1), seed), d = hash(w(xi + 1), w(yi + 1), seed);
  return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
}

/** Value noise along one yarn, its own for each yarn (`row`), repeating every `period`. */
function line(x, row, period, seed) {
  const xi = Math.floor(x), f = smooth(x - xi), w = (k) => ((k % period) + period) % period;
  return hash(w(xi), row, seed) + (hash(w(xi + 1), row, seed) - hash(w(xi), row, seed)) * f;
}

/** The cloth's colour at (u, v), each 0..1 across one swatch: [r, g, b]. */
function denimAt(u, v, shade, seed) {
  const [, warpHex, weftHex, slub, mottle] = shade, warp = rgb(warpHex), weft = rgb(weftHex);
  const x = u * WARP, y = v * WEFT, i = Math.floor(x), j = Math.floor(y), fu = x - i, fv = y - j;
  const iw = ((i % WARP) + WARP) % WARP, jw = ((j % WEFT) + WEFT) % WEFT;
  const up = ((iw + jw) % 4) !== 0;
  // (the whole swatch mottled, a little: a wash is never even)
  const m = 1 + mottle * (noise(u * 3, v * 3, 3, seed) - 0.5) * 2 + mottle * 0.5 * (noise(u * 9, v * 9, 9, seed + 1) - 0.5);
  let c, light;
  if (up) {
    // the warp yarn: its own shade, lighter slubs along it, round across, darker where it dives under the weft
    const along = (jw + fv) / WEFT;
    const own = 0.84 + 0.22 * hash(iw, 0, seed + 2) + 0.1 * (noise(along * 5, iw * 0.21, 5, seed + 4) - 0.5);
    const s = Math.max(0, line(along * 27, iw, 27, seed + 3) - 0.55) / 0.45;
    c = warp.map((w, k) => w + (weft[k] - w) * slub * s);
    const k = ((iw + jw) % 4) - 1, float = (k + fv) / 3;
    light = own * (0.8 + 0.2 * Math.sin(Math.PI * fu)) * (0.9 + 0.1 * Math.sin(Math.PI * float));
  } else {
    // the weft showing between, half hidden by the warp floats either side of it: a speck of its colour in their shade
    const edge = Math.sin(Math.PI * fu) * Math.sin(Math.PI * fv);
    c = warp.map((w, k) => w + (weft[k] - w) * WEFT_SHOWS * edge);
    light = 0.8 + 0.12 * edge;
  }
  // (a yarn's hairs: a fine grain over all of it)
  light *= 0.96 + 0.08 * hash(Math.floor(u * SIZE), Math.floor(v * SIZE), seed + 5);
  return c.map((ch) => Math.max(0, Math.min(255, Math.round(ch * light * m))));
}

const means = [];
const plain = Buffer.alloc(SIZE * SIZE * 3), trim = Buffer.alloc(SIZE * SIZE * 3);
for (let s = 0; s < 16; s++) {
  const cx = (s % 4) * CELL, cy = Math.floor(s / 4) * CELL, sum = [0, 0, 0];
  for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
    const c = denimAt(x / CELL, y / CELL, SHADES[s], 11 + s);
    plain.set(c, ((cy + y) * SIZE + cx + x) * 3);
    for (let k = 0; k < 3; k++) sum[k] += c[k];
  }
  means.push('#' + sum.map((v) => Math.round(v / (CELL * CELL)).toString(16).padStart(2, '0')).join(''));
  // (a strip: the same cloth along it, four swatches to its length)
  for (let y = 0; y < STRIP; y++) for (let x = 0; x < SIZE; x++) trim.set(denimAt((x % CELL) / CELL, y / CELL, SHADES[s], 11 + s), ((s * STRIP + y) * SIZE + x) * 3);
}
await sharp(plain, { raw: { width: SIZE, height: SIZE, channels: 3 } }).jpeg({ quality: 90 }).toFile('public/fabrics/denim-plain.jpg');
await sharp(trim, { raw: { width: SIZE, height: SIZE, channels: 3 } }).jpeg({ quality: 90 }).toFile('public/fabrics/denim-trim.jpg');
console.log('public/fabrics/denim-plain.jpg, denim-trim.jpg:', SIZE, 'px');
console.log('SWATCH_HEX.denim:', JSON.stringify(means).replaceAll('"', "'"));
