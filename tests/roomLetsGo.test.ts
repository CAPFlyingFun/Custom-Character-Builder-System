// @vitest-environment jsdom
/**
 * A CLOSED ROOM IS LET GO (PocketForge's agent, 2026-12-02: PocketForge opens a hidden room for each live body, bake and
 * live character and disposes it after, and two things kept every closed room in memory -- some 285 MB a room, four
 * opened and closed took his iPhone from 184 MB to 1.3 GB -- and one kept the first room for the life of the page).
 *
 * 1. The pose builder's panel listens on the page (pointerup / pointercancel) and `SarahLabScene.dispose()` never let it
 *    go. Every panel the room makes that listens on the document or the window is disposed with the room, and what the
 *    room hangs on the page itself (a typed value's look-up list) is taken off again.
 * 2. A top's frame carried her side's reach as an accessor laid on it after it was made; the browser keeps the first
 *    accessor in the hidden class later frames share, and through it the first room's fabric panel. A frame has no
 *    accessor of its own now (`frameReach`).
 *
 * The room itself, opened and closed in a browser: `node scripts/room/leak.mjs`.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { frameReach, topFrame } from '../src/sarahlab/topCut';
import { PoseBuilderPanel, type PoseBuilderHooks } from '../src/sarahlab/poseBuilderPanel';
import { createPoseStore } from '../src/sarahlab/poseStore';
import { attachLookup } from '../src/sarahlab/valueLookup';

afterEach(() => { vi.restoreAllMocks(); document.body.replaceChildren(); });

// (the repo's own files, read by path: under jsdom `import.meta.url` is not a file's)
const SRC = path.join(process.cwd(), 'src/sarahlab');
const read = (f: string) => readFileSync(path.join(SRC, f), 'utf8');

describe("what listens on the page is let go with the room", () => {
  it('every panel class that listens on the document or the window is disposed in the room\'s dispose()', () => {
    // (the classes: any in src/sarahlab whose own file adds a listener to the page)
    const listeners = new Set<string>();
    for (const f of readdirSync(SRC).filter((n) => n.endsWith('.ts'))) {
      const text = read(f);
      if (!/\b(doc|document|window|ownerDocument)\s*\??\.\s*addEventListener\(/.test(text)) continue;
      for (const m of text.matchAll(/export class (\w+)/g)) listeners.add(m[1]);
    }
    expect([...listeners].sort()).toEqual(['GarmentPanel', 'HeadPanel', 'PoseBuilderPanel', 'SkirtPanel']);
    const scene = read('SarahLabScene.ts');
    const body = scene.slice(scene.indexOf('    dispose() {\n      disposed = true;'));
    const end = body.indexOf('\n    },\n  };');
    expect(end).toBeGreaterThan(0);
    const dispose = body.slice(0, end);
    for (const cls of listeners) {
      const made = [...scene.matchAll(new RegExp(`(\\w+) = new ${cls}\\(`, 'g'))].map((m) => m[1]);
      expect(made.length, cls).toBeGreaterThan(0);
      for (const name of made) expect(dispose, `${name} (a ${cls}) let go in dispose()`).toMatch(new RegExp(`\\b${name}\\??\\.dispose\\(\\)`));
    }
    // (and every look-up list the room opens on the page, and the device's watcher)
    const lookups = [...scene.matchAll(/attachLookup\(/g)].length;
    expect(lookups).toBeGreaterThan(0);
    expect([...scene.matchAll(/letGoOnClose\.push\(attachLookup\(/g)].length).toBe(lookups);
    expect(dispose).toMatch(/for \(const off of letGoOnClose\.splice\(0\)\)/);
  });

  it('the pose builder takes off every listener it put on the page', () => {
    const on = new Map<string, number>();
    const key = (t: string, fn: unknown, o: unknown) => `${t}|${typeof o === 'boolean' ? o : !!(o as { capture?: boolean } | undefined)?.capture}|${String(fn === undefined)}`;
    const fns = new Set<unknown>();
    vi.spyOn(document, 'addEventListener').mockImplementation(((t: string, fn: unknown, o: unknown) => { fns.add(fn); on.set(key(t, fn, o), (on.get(key(t, fn, o)) ?? 0) + 1); }) as never);
    vi.spyOn(document, 'removeEventListener').mockImplementation(((t: string, fn: unknown, o: unknown) => { if (fns.has(fn)) on.set(key(t, fn, o), (on.get(key(t, fn, o)) ?? 0) - 1); }) as never);
    const hooks: PoseBuilderHooks = { startFrom: () => ({ name: 'now', support: 'feet', seat: 0.45, body: { yaw: 0, pitch: 0, roll: 0 }, angles: {} }), show: () => {}, play: () => {}, playing: () => null, scrub: () => {}, store: createPoseStore(null), library: () => [], download: () => {} };
    const panel = new PoseBuilderPanel(hooks);
    document.body.appendChild(panel.root);
    expect([...on.values()].reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    panel.dispose();
    expect([...on.values()].every((n) => n === 0)).toBe(true);
    expect(panel.root.isConnected).toBe(false);
  });

  it("a typed value's look-up list is taken off the page when it is let go", () => {
    const input = document.createElement('input');
    document.body.appendChild(input);
    const off = attachLookup(input, { min: 0, max: 200, pick: () => {} });
    expect(document.querySelectorAll('[data-role="value-lookup"]').length).toBe(1);
    input.dispatchEvent(new Event('focus'));
    off();
    expect(document.querySelectorAll('[data-role="value-lookup"]').length).toBe(0);
  });
});

describe("a top's frame has no accessor of its own", () => {
  /** Two flat sheets, her front and her back, her joints (tests/topCut.test.ts's paper doll, smaller). */
  function doll(armSkin?: (v: number) => boolean) {
    const rest: number[] = [], index: number[] = [];
    for (const z of [0.1, -0.1]) {
      const b = rest.length / 3;
      for (let i = 0; i <= 50; i++) { const x = -0.25 + i * 0.01; rest.push(x, 0.7, z, x, 1.45 - 0.2 * Math.abs(x), z); }
      for (let i = 0; i < 50; i++) { const a = b + i * 2; index.push(a, a + 2, a + 3, a, a + 3, a + 1); }
    }
    const at = (x: number, y: number): [number, number, number] => [x, y, 0];
    const joints = { neck: at(0, 1.4), hipL: at(0.1, 0.9), hipR: at(-0.1, 0.9), shoulderL: at(0.15, 1.36), elbowL: at(0.306, 1.152), wristL: at(0.45, 0.96), shoulderR: at(-0.15, 1.36), elbowR: at(-0.306, 1.152), wristR: at(-0.45, 0.96) };
    return topFrame({ rest, index, unitsPerMetre: 1, joints, ...(armSkin ? { armSkin } : {}) });
  }
  it('every own property of a frame is plain data, and her side\'s reach is laid once, on asking', () => {
    const arm = vi.fn((v: number) => v % 102 > 90);
    const frame = doll(arm);
    for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(frame))) expect(d.get ?? d.set, k).toBeUndefined();
    expect('reach' in frame).toBe(false);
    expect(arm).not.toHaveBeenCalled();
    const reach = frameReach(frame);
    expect(reach).toBeDefined();
    expect(reach![0]).toBeInstanceOf(Float32Array);
    expect(reach![0].length).toBe(frame.cols * frame.rows);
    const asked = arm.mock.calls.length;
    expect(frameReach(frame)).toBe(reach);
    expect(arm.mock.calls.length).toBe(asked);
    // (a frame made without her arm's skin has none)
    expect(frameReach(doll())).toBeUndefined();
  });
});
