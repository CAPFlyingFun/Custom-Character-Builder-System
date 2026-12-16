/**
 * Metered loading (src/assets/assets.ts `loadModel` with a meter; Joshua, 2026-10-20: "use the existing loading
 * pipeline instead of downloading the same assets twice"). The bytes are fetched once, counted as they stream, and
 * handed to GLTFLoader's own parse -- a .gltf's external buffers included, which GLTFLoader asks for as it parses.
 * The totals come from the build's size manifest, which counts a .gltf with every buffer it names.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { assetBytes, fetchBytes, loadModel } from '../src/assets/assets';
import { LoadMeter } from '../src/assets/loadMeter';
import { recoveredPartPath, recoveredPartsFor, wornGarments, GARMENTS, RECOVERED_SHIRTS, OUTFITS, PAINTED_DEFAULT_OUTFIT, SARAH_DEFAULT_OUTFIT, SARAH_V2_BODY_MODEL, RECOVERED_GARMENTS, nextOutfit, outfitWorn, onMenu, type Garment } from '../src/sarahlab/sarahLabTool';
import * as THREE from 'three';

/**
 * What a model weighs wherever it is kept: the shipped site's manifest for what is in `public/`, and the same rule (a
 * .gltf is its JSON plus every buffer it names) read from `assets-archive/` for the modelled outfits moved out of the
 * site (Joshua, 2026-10-22, after Replit's audit). The comparisons below are of what the room USED to wait for.
 */
function bytesOf(path: string): number {
  const shipped = assetBytes(path);
  if (shipped !== null) return shipped;
  const file = `assets-archive/${path}`;
  if (!existsSync(file)) return NaN;
  if (!path.endsWith('.gltf')) return statSync(file).size;
  const json = JSON.parse(readFileSync(file, 'utf8')) as { buffers: { uri?: string }[] };
  const parts = new Set(json.buffers.filter((b) => b.uri).map((b) => `assets-archive/models/${b.uri}`));
  return statSync(file).size + [...parts].reduce((sum, q) => sum + statSync(q).size, 0);
}

/** A response that streams `bytes` in `chunk`-sized pieces. */
function streamed(bytes: Uint8Array, chunk: number, headers: Record<string, string> = {}): Response {
  let at = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (at >= bytes.length) { controller.close(); return; }
      controller.enqueue(bytes.slice(at, at + chunk)); at += chunk;
    },
  });
  return new Response(body, { status: 200, headers });
}

afterEach(() => { vi.unstubAllGlobals(); });

describe('fetchBytes', () => {
  it('streams into one buffer, reporting every chunk, whether or not the size was known', async () => {
    const data = Uint8Array.from({ length: 10_000 }, (_, i) => i % 251);
    for (const expected of [10_000, null, 4_000]) {
      vi.stubGlobal('fetch', async () => streamed(data, 777));
      let heard = 0;
      const { buffer } = await fetchBytes('x.bin', expected, (n) => { heard += n; });
      expect(heard).toBe(10_000);
      expect(new Uint8Array(buffer)).toEqual(data);
    }
  });

  it('fails loudly on an HTTP error', async () => {
    vi.stubGlobal('fetch', async () => new Response('missing', { status: 404 }));
    await expect(fetchBytes('gone.bin', null, () => {})).rejects.toThrow(/404/);
  });
});

describe('loadModel with a meter', () => {
  it('parses a .gltf whose buffer is fetched through the meter, once, at the URL GLTFLoader would use', async () => {
    // one triangle, its positions in an external buffer
    const positions = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]);
    const bin = new Uint8Array(positions.buffer);
    const json = new TextEncoder().encode(JSON.stringify({
      asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
      meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
      accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [1, 1, 0] }],
      bufferViews: [{ buffer: 0, byteLength: bin.byteLength }],
      buffers: [{ uri: 'tri-parts/tri.bin', byteLength: bin.byteLength }],
    }));
    const asked: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => { asked.push(String(url)); return streamed(String(url).includes('.bin') ? bin : json, 16); });
    const meter = new LoadMeter();
    meter.start('test');
    let told = 0;
    const scene = await loadModel('models/tri.gltf', () => new THREE.Object3D(), { meter, onDownloaded: () => { told++; } });
    expect(scene.userData.isPlaceholder).toBeUndefined();
    let mesh: THREE.Mesh | null = null;
    scene.traverse((n) => { if ((n as THREE.Mesh).isMesh) mesh = n as THREE.Mesh; });
    expect(mesh).not.toBeNull();
    expect(asked).toHaveLength(2);
    expect(asked[1]).toMatch(/models\/tri-parts\/tri\.bin$/);
    const s = meter.snapshot();
    expect(s.received).toBe(json.byteLength + bin.byteLength);
    expect(s.phase).toBe('preparing'); // every byte in; the scene says when she is ready
    expect(told).toBe(1);
  });

  it('cancels without retrying or standing in a placeholder', async () => {
    const abort = new AbortController();
    vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => { abort.abort(); if (init?.signal?.aborted) throw Object.assign(new Error('aborted'), { name: 'AbortError' }); return new Response(''); });
    const meter = new LoadMeter();
    meter.start('test');
    await expect(loadModel('models/x.glb', () => new THREE.Object3D(), { meter, signal: abort.signal })).rejects.toThrow();
    expect(meter.snapshot().received).toBe(0);
  });
});

describe('the size manifest', () => {
  it('weighs a .glb as its file and a .gltf as its JSON plus every buffer it names', () => {
    expect(assetBytes(SARAH_V2_BODY_MODEL)).toBe(statSync(`public/${SARAH_V2_BODY_MODEL}`).size);
    for (const file of readdirSync('public/models').filter((f) => f.endsWith('.gltf'))) {
      const path = `models/${file}`;
      const json = JSON.parse(readFileSync(`public/${path}`, 'utf8')) as { buffers: { uri?: string }[] };
      const parts = new Set(json.buffers.filter((b) => b.uri).map((b) => `public/models/${b.uri}`));
      expect(assetBytes(path)).toBe(statSync(`public/${path}`).size + [...parts].reduce((sum, p) => sum + statSync(p).size, 0));
    }
    expect(assetBytes('models/no-such-file.glb')).toBeNull();
  });
  it('ships none of the modelled outfits the room no longer offers (Joshua, 2026-10-22): they are kept in assets-archive', () => {
    for (const path of ['models/sarah-v2-body.glb', 'models/sarah-v2-leggings.glb', 'models/sarah-v2-leggings-low.glb', 'models/sarah-v2-relaxed-high.gltf', 'models/sarah-v2-spandex-low.gltf']) {
      expect(assetBytes(path), path).toBeNull();
      expect(existsSync(`assets-archive/${path}`), path).toBe(true);
    }
    expect(Number.isFinite(bytesOf('models/sarah-v2-relaxed-high.gltf'))).toBe(true);
  });
});

describe('the room opens with only what she has on', () => {
  const all = [...GARMENTS, ...RECOVERED_SHIRTS];
  it('fetches each outfit its own files and no others, the small ones first', () => {
    expect(recoveredPartsFor(wornGarments(0, all))).toEqual(['leggings', 'relaxed-high']);
    expect(recoveredPartsFor(wornGarments(1, all))).toEqual(['leggings-low', 'relaxed-low']);
    // (the bikini's bottom is made from her skin: nothing fetched -- skinShellMesh.ts)
    expect(recoveredPartsFor(wornGarments(2, all))).toEqual([]);
    expect(recoveredPartsFor(wornGarments(3, all))).toEqual([]);
    expect(recoveredPartsFor(wornGarments(4, all))).toEqual([]);
    expect(recoveredPartsFor(wornGarments(5, all))).toEqual(['leggings', 'spandex-high']);
    expect(recoveredPartsFor(wornGarments(6, all))).toEqual(['leggings-low', 'spandex-low']);
    // Sarah's new raglan tee (2026-10-27) and her red light spandex tee (2026-10-23): each the light tee's one small file
    // (the new tee wears its material), with the leggings painted under it
    for (const i of [7, 8]) {
      expect(recoveredPartsFor(wornGarments(i, all))).toEqual(['spandex-lite']);
      expect(OUTFITS[i].paint?.length).toBe(1);
    }
    expect(OUTFITS[7].procedural).toBe('raglan');
    expect(OUTFITS[8].procedural).toBeUndefined();
    // the painted outfits (Joshua, 2026-10-21) download nothing: they are paint on her own skin
    // (but the three with the cloth tee and a skirt, which paint nothing since 2026-11-17 -- Joshua: "Did you remove all
    // the paint under the skirts? That would allow more flexibility for undergarments or none": a tee and a sheet)
    for (let i = 9; i < OUTFITS.length; i++) expect((OUTFITS[i].paint?.length ?? 0) > 0 || (!!OUTFITS[i].skirt && !!OUTFITS[i].procedural)).toBe(true);
    for (let i = 9; i < 36; i++) expect(recoveredPartsFor(wornGarments(i, all))).toEqual([]);
    // THE TEN CLOTH TOPS (Joshua, 2026-11-16: "Just add, don't replace. Just the 10 is fine"): the new tee in ten cuts,
    // each over painted leggings and each fetching only the light tee its material is borrowed from, as the red one does
    for (let i = 36; i < 46; i++) {
      expect(OUTFITS[i].procedural).toBeDefined();
      expect(OUTFITS[i].name.startsWith('cloth ')).toBe(true);
      expect(recoveredPartsFor(wornGarments(i, all))).toEqual(recoveredPartsFor(wornGarments(7, all)));
    }
    // seven modelled, the new tee and the light tee, then the painted ones: Sarah's own red tee and leggings (2026-10-23),
    // the white tee's six, the three drawn from his sheet of tops (2026-11-14: the scoop, the ringer, the long sleeve)
    // and the other eleven of his sixteen (2026-11-15: the tank to the button-up), then the six tight ones of his sheet
    // of bottoms (the same day: the high-rise leggings to the bike shorts)
    // ...and the ten cloth tops (2026-11-16), put after them all
    // ...and the skirts' pilot (the same day): four of them, a sheet of cloth under a painted crop tee (nothing painted
    // under the sheet since 2026-11-17), fetching nothing
    for (let i = 46; i < 50; i++) { expect(OUTFITS[i].skirt).toBeDefined(); expect(recoveredPartsFor(wornGarments(i, all))).toEqual([]); }
    // ...and three with the cloth tee over or under a skirt, fetching the light tee alone, as every cloth tee does
    for (let i = 50; i < 53; i++) { expect(OUTFITS[i].skirt).toBeDefined(); expect(OUTFITS[i].procedural).toBe('raglan'); expect(recoveredPartsFor(wornGarments(i, all))).toEqual(recoveredPartsFor(wornGarments(7, all))); }
    // ...and HIS six (2026-11-20), all paint, fetching nothing, offered on him alone
    for (let i = 53; i < 59; i++) { expect(OUTFITS[i].his).toBe(true); expect(OUTFITS[i].paint?.length).toBeGreaterThan(0); expect(recoveredPartsFor(wornGarments(i, all))).toEqual([]); }
    // ...and HIS three cloth tees (the same day): drafted on him, fetching nothing (her light tee's file is hers)
    for (let i = 59; i < 62; i++) { expect(OUTFITS[i].his).toBe(true); expect(OUTFITS[i].procedural).toBe('raglan'); expect(recoveredPartsFor(wornGarments(i, all))).toEqual([]); }
    // ...and HIS true briefs (2026-11-30): paint, fetching nothing
    expect(OUTFITS[62].his).toBe(true); expect(OUTFITS[62].paint?.[0]?.template).toBe('briefsMale'); expect(recoveredPartsFor(wornGarments(62, all))).toEqual([]);
    // ...and the cloth tee over the pencil skirt (2026-12-03), fetching the light tee alone
    expect(OUTFITS[63].name).toBe('cloth tee over pencil skirt (under belly)'); expect(OUTFITS[63].skirt?.fit).toBe(0); expect(OUTFITS[63].procedural).toBe('raglan');
    expect(recoveredPartsFor(wornGarments(63, all))).toEqual(recoveredPartsFor(wornGarments(7, all)));
    // MEASURED: the legacy catalog has 64 entries; the space collection appends 13 female and 3 male sets.
    const space = OUTFITS.slice(64, 80);
    expect(space.filter(o => !o.his)).toHaveLength(13);
    expect(space.filter(o => o.his)).toHaveLength(3);
    for (const o of space) {
      expect(o.description).toBeTruthy();
      expect(o.garments).toEqual([]);
      expect(o.paint?.length).toBeGreaterThan(0);
    }
    // ...and the skinny jeans (2026-12-16), hers and his, all paint, fetching nothing
    expect(OUTFITS.slice(80, 82).map((o) => [o.name, !!o.his])).toEqual([['painted skinny jeans + crop tee', false], ['his skinny jeans + tee', true]]);
    // ...and his own cards of four tops there were (the same day), all paint
    expect(OUTFITS.slice(82).map((o) => o.name)).toEqual(['his henley + jeans', 'his polo shirt + jeans', 'his button-up shirt + jeans', 'his raglan tee + athletic shorts']);
    for (const o of OUTFITS.slice(82)) expect(o.his).toBe(true);
    for (let i = 80; i < OUTFITS.length; i++) expect(recoveredPartsFor(wornGarments(i, all))).toEqual([]);
  });

  it('cycles through the painted outfits, the light tee, the bikini and none on the slim v2 body, never the big modelled shirts and leggings', () => {
    // what the slim body file carries, plus every garment with its own file
    const slim: Garment[] = [...new Set<Garment>(['bikini', ...RECOVERED_GARMENTS, ...RECOVERED_SHIRTS])];
    const seen: number[] = [];
    for (let i = PAINTED_DEFAULT_OUTFIT, n = 0; n < OUTFITS.length; n++) { i = nextOutfit(i, slim); seen.push(i); }
    // the big modelled shirts and leggings are kept but not offered (Joshua, 2026-10-22): bikini, none, the light tee and
    // the painted ones (the light tee is the one outfit with both a garment and paint)
    // (the bikini's bottom is painted now: it is among the painted ones as well -- Joshua, 2026-11-12)
    // (and the three with the cloth tee and a skirt, which paint nothing since 2026-11-17 and are offered all the same)
    // (and since 2026-12-03 not the skirts kept off the menu while they are fixed: `OUTFITS_OFF_MENU`)
    expect([...new Set(seen)].sort((a, b) => a - b)).toEqual([...new Set([2, 4, ...OUTFITS.map((o, i) => ((o.paint || o.skirt) && !o.his && onMenu(i) ? i : -1)).filter((i) => i >= 0)])].sort((a, b) => a - b));
    expect(seen).toContain(SARAH_DEFAULT_OUTFIT);
  });

  // (a fault found 2026-11-13, there since this site was split from the game: MODEL pressed round to v2-body again left
  // her in outfit 0 -- the game's 66 MB relaxed shirt, which this site does not have -- and the room said "Her outfit
  // could not be downloaded" until BACK)
  it('on the slim v2 body she is never left in an outfit whose files this site does not have', () => {
    const slim: Garment[] = [...new Set<Garment>(['bikini', ...RECOVERED_GARMENTS, ...RECOVERED_SHIRTS])];
    for (let i = 0; i < OUTFITS.length; i++) {
      const worn = outfitWorn(i, slim);
      for (const file of recoveredPartsFor(wornGarments(worn, slim)).map(recoveredPartPath)) expect(existsSync(`public/${file}`), `asked for ${OUTFITS[i].name}, wears ${OUTFITS[worn].name}: ${file}`).toBe(true);
    }
    // the big modelled shirts and leggings become the outfit the room opens her in; what OUTFIT offers stays itself
    for (const i of [0, 1, 5, 6]) expect(outfitWorn(i, slim), OUTFITS[i].name).toBe(SARAH_DEFAULT_OUTFIT);
    const hersLast = OUTFITS.length - 1 - [...OUTFITS].reverse().findIndex((o) => !o.his);
    for (const i of [2, 4, SARAH_DEFAULT_OUTFIT, PAINTED_DEFAULT_OUTFIT, hersLast]) expect(outfitWorn(i, slim), OUTFITS[i].name).toBe(i);
    // (an outfit of his: on her it is her own; -1 is the last outfit, hers since 2026-12-03)
    expect(outfitWorn(OUTFITS.findIndex((o) => o.his), slim)).toBe(SARAH_DEFAULT_OUTFIT);
    expect(outfitWorn(-1, slim)).toBe(SARAH_DEFAULT_OUTFIT); // Last entry now belongs to the male base.
    // a model without her painted outfits keeps its own first outfit, and is put in it from a painted one
    expect(outfitWorn(0, ['shirtAthletic', 'leggings'])).toBe(0);
    expect(outfitWorn(SARAH_DEFAULT_OUTFIT, ['shirtAthletic', 'leggings'])).toBe(0);
  });

  it('downloads less than the four files it used to wait for, and every file has a size', () => {
    const opening = ['models/sarah-v2-body.glb', ...recoveredPartsFor(wornGarments(0, all)).map(recoveredPartPath)];
    const before = ['models/sarah-v2-body.glb', ...['bottom', 'leggings', 'relaxed-high', 'leggings-low'].map((p) => recoveredPartPath(p as never))];
    const sum = (paths: string[]) => paths.reduce((s, p) => s + bytesOf(p), 0);
    expect(Number.isFinite(sum(before))).toBe(true);
    expect(sum(before) - sum(opening)).toBe(bytesOf('models/sarah-v2-bottom.glb') + bytesOf('models/sarah-v2-leggings-low.glb'));
  });

  it('opens in the light spandex tee: the slim body and its one small file, under a fifth of what it used to wait for', () => {
    const opening = [SARAH_V2_BODY_MODEL, ...recoveredPartsFor(wornGarments(SARAH_DEFAULT_OUTFIT, all)).map(recoveredPartPath)];
    const before = ['models/sarah-v2-body.glb', ...['bottom', 'leggings', 'relaxed-high', 'leggings-low'].map((p) => recoveredPartPath(p as never))];
    const sum = (paths: string[]) => paths.reduce((s, p) => s + bytesOf(p), 0);
    expect(opening).toEqual(['models/sarah-v2-body-slim.glb', 'models/sarah-v2-spandex-lite.glb']);
    expect(sum(opening)).toBeLessThan(sum(before) / 5);
    // the light tee is a twentieth of the modelled tee it was made from
    expect(bytesOf('models/sarah-v2-spandex-lite.glb')).toBeLessThan(5 * 1024 * 1024);
    // the painted outfit still downloads nothing
    expect(recoveredPartsFor(wornGarments(PAINTED_DEFAULT_OUTFIT, all))).toEqual([]);
  });
});
