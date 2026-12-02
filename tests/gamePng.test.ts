import { describe, expect, it } from 'vitest';
import { inflateSync, crc32 } from 'node:zlib';
import { encodePng, growUnder } from '../src/sarahlab/gameSkin/png';

/** A PNG's RGBA back, every filter undone (8-bit RGBA, not interlaced), and its chunks' CRCs checked. */
function decode(png: Uint8Array): { width: number; height: number; rgba: Uint8Array } {
  expect(Array.from(png.subarray(0, 8))).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const dv = new DataView(png.buffer, png.byteOffset, png.byteLength);
  let at = 8, width = 0, height = 0; const idat: Uint8Array[] = [];
  for (;;) {
    const len = dv.getUint32(at), type = String.fromCharCode(...png.subarray(at + 4, at + 8)), data = png.subarray(at + 8, at + 8 + len);
    expect(dv.getUint32(at + 8 + len)).toBe(crc32(png.subarray(at + 4, at + 8 + len)));
    if (type === 'IHDR') { width = dv.getUint32(at + 8); height = dv.getUint32(at + 12); expect([data[8], data[9], data[12]]).toEqual([8, 6, 0]); }
    if (type === 'IDAT') idat.push(data);
    at += 12 + len;
    if (type === 'IEND') break;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = width * 4, out = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const x = raw[y * (stride + 1) + 1 + i], a = i >= 4 ? out[y * stride + i - 4] : 0, b = y ? out[(y - 1) * stride + i] : 0, c = y && i >= 4 ? out[(y - 1) * stride + i - 4] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      out[y * stride + i] = (x + pred) & 0xff;
    }
  }
  return { width, height, rgba: out };
}

describe('a picture with see-through texels, written straight', () => {
  it('keeps every byte, the colour under alpha 0 among them', () => {
    const w = 37, h = 23, rgba = new Uint8Array(w * h * 4);
    let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) >>> 0) >>> 24;
    for (let i = 0; i < rgba.length; i++) rgba[i] = (i >> 2) % 5 === 0 ? rnd() : (i * 13) & 0xff;
    for (let i = 0; i < w * h; i += 3) rgba[i * 4 + 3] = 0; // see-through, its colour kept
    const back = decode(encodePng(rgba, w, h));
    expect([back.width, back.height]).toEqual([w, h]);
    expect(Array.from(back.rgba)).toEqual(Array.from(rgba));
  });

  it('refuses bytes that are not the size given', () => {
    expect(() => encodePng(new Uint8Array(10), 2, 2)).toThrow();
  });

  it('grows the colour under see-through texels from the nearest ones with any, their alpha kept', () => {
    const w = 8, h = 4, rgba = new Uint8Array(w * h * 4);
    // a column of brown at x = 1, see-through and black everywhere else
    for (let y = 0; y < h; y++) rgba.set([90, 60, 30, 200], (y * w + 1) * 4);
    const grown = growUnder(rgba, w, h);
    for (let i = 0; i < w * h; i++) {
      expect(grown[i * 4 + 3]).toBe(rgba[i * 4 + 3]);
      expect(Array.from(grown.subarray(i * 4, i * 4 + 3))).toEqual([90, 60, 30]);
    }
    // nothing of any alpha: as it was
    const none = new Uint8Array(w * h * 4);
    expect(Array.from(growUnder(none, w, h))).toEqual(Array.from(none));
  });
});
