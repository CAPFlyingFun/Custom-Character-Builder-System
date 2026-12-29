// @vitest-environment jsdom
/**
 * NEW SKIN in SETTINGS (Joshua, 2026-12-23: "It's not downloading the new skin and keeps restarting… can you move to settings
 * with the option to save/download locally or show a loading bar?"): our own skin's files downloaded on purpose and kept on
 * the device with their progress (pwa/keepFiles.ts), and the card that offers it (settingsPanel.ts).
 */
import { describe, expect, it } from 'vitest';
import { downloadAndKeep, keptOf, type KeepEnv, type KeepFile } from '../src/pwa/keepFiles';
import { GRAPHICS_DEFAULT, graphicsInForce } from '../src/sarahlab/graphicsSettings';
import { SETTINGS_ACTION, SETTINGS_FIELD, settingsPanel, type GameBody, type NewSkinState } from '../src/sarahlab/settingsPanel';
import type { SkinDevice } from '../src/sarahlab/skinChoice';

/** A cache store and a server in memory: `files` the server's, `cut` an address whose answer breaks part-way. */
function world(files: Record<string, Uint8Array>, cut?: string) {
  const kept = new Map<string, Uint8Array>();
  const fetched: string[] = [];
  const env: KeepEnv = {
    cache: {
      match: async (url) => (kept.has(url) ? new Response(kept.get(url)!.slice()) : undefined),
      put: async (url, r) => { kept.set(url, new Uint8Array(await r.arrayBuffer())); },
    },
    fetch: async (url) => {
      fetched.push(url);
      const bytes = files[url];
      if (!bytes) return new Response('', { status: 404 });
      // handed over in pieces, as a network does; a cut one errors half-way
      const half = Math.floor(bytes.length / 2);
      const body = new ReadableStream<Uint8Array>({
        start(c) { c.enqueue(bytes.slice(0, half)); if (url === cut) { c.error(new Error('connection lost')); return; } c.enqueue(bytes.slice(half)); c.close(); },
      });
      return new Response(body, { status: 200, headers: { 'content-type': 'model/gltf-binary' } });
    },
  };
  return { env, kept, fetched };
}

const bytes = (n: number, v: number) => new Uint8Array(n).fill(v);
const files: KeepFile[] = [{ url: 'https://x/a.glb?r=1', bytes: 1000 }, { url: 'https://x/a-link.bin?r=1', bytes: 3000 }];

describe('our own skin downloaded and kept on the device', () => {
  it('keeps each file whole, its bytes as served, and counts up to all of them', async () => {
    const w = world({ [files[0].url]: bytes(1000, 1), [files[1].url]: bytes(3000, 2) });
    const told: number[] = [];
    const r = await downloadAndKeep(files, w.env, (have, of) => { expect(of).toBe(4000); told.push(have); });
    expect(r.end).toBe('kept');
    expect(w.kept.get(files[0].url)).toEqual(bytes(1000, 1));
    expect(w.kept.get(files[1].url)).toEqual(bytes(3000, 2));
    // (a bar that only goes up, and ends full)
    for (let i = 1; i < told.length; i++) expect(told[i]).toBeGreaterThanOrEqual(told[i - 1]);
    expect(told.at(-1)).toBe(4000);
    expect(told.length).toBeGreaterThan(2);
    expect(await keptOf(files, w.env)).toEqual({ have: 2, haveBytes: 4000, of: 2, ofBytes: 4000 });
  });

  it('a file cut short is not kept, the one before it stays, and a second press fetches only what is missing', async () => {
    const w = world({ [files[0].url]: bytes(1000, 1), [files[1].url]: bytes(3000, 2) }, files[1].url);
    const r = await downloadAndKeep(files, w.env, () => {});
    expect(r.end).toBe('stopped');
    expect(r.error).toContain('connection lost');
    expect(w.kept.has(files[0].url)).toBe(true);
    expect(w.kept.has(files[1].url)).toBe(false);
    expect((await keptOf(files, w.env)).have).toBe(1);
    const again = world({ [files[0].url]: bytes(1000, 1), [files[1].url]: bytes(3000, 2) });
    for (const [k, v] of w.kept) again.kept.set(k, v);
    expect((await downloadAndKeep(files, again.env, () => {})).end).toBe('kept');
    expect(again.fetched).toEqual([files[1].url]);
  });

  it('a file the server has not got stops it and says so', async () => {
    const w = world({ [files[0].url]: bytes(1000, 1) });
    const r = await downloadAndKeep(files, w.env, () => {});
    expect(r).toEqual({ end: 'stopped', error: 'HTTP 404' });
  });

  it('where the browser keeps nothing, nothing is fetched', async () => {
    const w = world({ [files[0].url]: bytes(1000, 1) });
    const r = await downloadAndKeep(files, { ...w.env, cache: null }, () => {});
    expect(r.end).toBe('stopped');
    expect(w.fetched).toEqual([]);
    expect(await keptOf(files, { cache: null })).toEqual({ have: 0, haveBytes: 0, of: 2, ofBytes: 4000 });
  });
});

describe('SETTINGS · NEW SKIN', () => {
  const pc: SkinDevice = { asked: null, measuring: false, coarse: false, fine: true, width: 2560, height: 1440, ratio: 1 };
  function room(first: Partial<NewSkinState> = {}) {
    let s: NewSkinState = { offered: true, kept: 'none', downloading: false, haveBytes: 0, ofBytes: 16 * 1048576, error: '', worn: false, loading: false, failed: false, ...first };
    const asked: string[] = [];
    const panel = settingsPanel(document, {
      settings: () => GRAPHICS_DEFAULT, inForce: () => graphicsInForce(GRAPHICS_DEFAULT, pc), wouldBe: (g) => graphicsInForce(g, pc),
      change: () => {}, apply: () => {}, theme: () => 'light', setTheme: () => {},
      deviceLine: () => '', notice: () => '', skinLine: () => '', version: '0.9.97',
      gameBody: { asked: () => 'full' as GameBody, set: () => {}, offered: () => true, line: () => '' },
      newSkin: { state: () => s, download: () => asked.push('download'), wear: (on) => asked.push(on ? 'wear' : 'meshy') },
    });
    panel.refresh();
    const q = <T extends HTMLElement>(sel: string) => panel.element.querySelector<T>(sel)!;
    return {
      set(next: Partial<NewSkinState>) { s = { ...s, ...next }; panel.refresh(); },
      asked,
      download: () => q<HTMLButtonElement>(`[data-action="${SETTINGS_ACTION.newSkinDownload}"]`),
      wear: () => q<HTMLButtonElement>(`[data-action="${SETTINGS_ACTION.newSkinWear}"]`),
      line: () => q<HTMLElement>(`[data-field="${SETTINGS_FIELD.newSkin}"]`).textContent ?? '',
      bar: () => q<HTMLElement>(`[data-field="${SETTINGS_FIELD.newSkinBar}"]`),
      own: () => q<HTMLButtonElement>(`[data-action="${SETTINGS_ACTION.gameBody}own"]`),
    };
  }

  it('offers the download first, with its size, and not WEAR', () => {
    const r = room();
    expect(r.download().style.display).toBe('');
    expect(r.download().textContent).toBe('DOWNLOAD TO THIS DEVICE · 16.0 MB');
    expect(r.wear().style.display).toBe('none');
    expect(r.line()).toContain('Not on this device yet');
    r.download().click();
    expect(r.asked).toEqual(['download']);
  });

  it('draws a bar while it downloads, and says how far', () => {
    const r = room({ downloading: true, haveBytes: 4 * 1048576 });
    expect(r.bar().style.display).toBe('');
    expect((r.bar().firstElementChild as HTMLElement).style.width).toBe('25%');
    expect(r.download().disabled).toBe(true);
    expect(r.download().textContent).toBe('DOWNLOADING… 25%');
    expect(r.line()).toContain('4.0 MB of 16.0 MB');
  });

  it('a stopped download is carried on, and says why it stopped', () => {
    const r = room({ kept: 'part', haveBytes: 8 * 1048576, error: 'HTTP 503' });
    expect(r.download().textContent).toBe('CARRY ON DOWNLOADING');
    expect(r.line()).toContain('HTTP 503');
  });

  it('once kept: WEAR NEW SKIN, then BACK TO MESHY SKIN; while it is put on, it says so', () => {
    const r = room({ kept: 'all', haveBytes: 16 * 1048576 });
    expect(r.download().style.display).toBe('none');
    expect(r.wear().textContent).toBe('WEAR NEW SKIN');
    r.wear().click();
    expect(r.asked).toEqual(['wear']);
    r.set({ loading: true });
    expect(r.wear().textContent).toBe('PUTTING IT ON…');
    expect(r.wear().disabled).toBe(true);
    r.set({ loading: false, worn: true });
    expect(r.wear().textContent).toBe('BACK TO MESHY SKIN');
    r.wear().click();
    expect(r.asked).toEqual(['wear', 'meshy']);
  });

  it('where the browser keeps nothing, WEAR is offered and says it downloads each time', () => {
    const r = room({ kept: 'cannot' });
    expect(r.download().style.display).toBe('none');
    expect(r.wear().style.display).toBe('');
    expect(r.line()).toContain('downloads each time');
  });

  it('on the male base model it offers nothing; GAME BODY has no OWN chip beside it', () => {
    const r = room({ offered: false });
    expect(r.download().style.display).toBe('none');
    expect(r.wear().style.display).toBe('none');
    expect(r.line()).toContain('female base model');
    expect(r.own().style.display).toBe('none');
  });
});

describe('SETTINGS · NEW SKIN as her body: one button (Joshua, 2026-12-28)', () => {
  const pc: SkinDevice = { asked: null, measuring: false, coarse: false, fine: true, width: 2560, height: 1440, ratio: 1 };
  function room(first: Partial<NewSkinState> = {}) {
    let s: NewSkinState = { offered: true, kept: 'none', downloading: false, haveBytes: 0, ofBytes: 24 * 1048576, error: '', worn: false, loading: false, failed: false, asBody: true, ...first };
    const asked: string[] = [];
    const panel = settingsPanel(document, {
      settings: () => GRAPHICS_DEFAULT, inForce: () => graphicsInForce(GRAPHICS_DEFAULT, pc), wouldBe: (g) => graphicsInForce(g, pc),
      change: () => {}, apply: () => {}, theme: () => 'light', setTheme: () => {},
      deviceLine: () => '', notice: () => '', skinLine: () => '', version: '0.9.103',
      gameBody: { asked: () => 'full' as GameBody, set: () => {}, offered: () => true, line: () => '' },
      newSkin: { state: () => s, download: () => asked.push('download'), wear: (on) => asked.push(on ? 'wear' : 'meshy') },
      herBody: { now: () => (s.worn ? 'own' : null), set: (n) => asked.push(`herBody:${n}`) },
    });
    panel.refresh();
    const q = <T extends HTMLElement>(sel: string) => panel.element.querySelector<T>(sel)!;
    return {
      set(next: Partial<NewSkinState>) { s = { ...s, ...next }; panel.refresh(); },
      asked,
      download: () => q<HTMLButtonElement>(`[data-action="${SETTINGS_ACTION.newSkinDownload}"]`),
      wear: () => q<HTMLButtonElement>(`[data-action="${SETTINGS_ACTION.newSkinWear}"]`),
      body: () => q<HTMLButtonElement>(`[data-action="${SETTINGS_ACTION.herBody}"]`),
      line: () => q<HTMLElement>(`[data-field="${SETTINGS_FIELD.newSkin}"]`).textContent ?? '',
      bar: () => q<HTMLElement>(`[data-field="${SETTINGS_FIELD.newSkinBar}"]`),
    };
  }

  it('not kept: one WEAR button that downloads first, no separate DOWNLOAD or AS HER BODY button', () => {
    const r = room();
    expect(r.download().style.display).toBe('none');
    expect(r.body().style.display).toBe('none');
    expect(r.wear().style.display).toBe('');
    expect(r.wear().textContent).toBe('WEAR NEW SKIN · downloads 24.0 MB first');
    expect(r.line()).toContain('WEAR downloads it first, then loads the room again');
    r.wear().click();
    expect(r.asked).toEqual(['wear']);
  });

  it('while it downloads: the bar, how far, and the button held', () => {
    const r = room({ downloading: true, haveBytes: 6 * 1048576 });
    expect(r.bar().style.display).toBe('');
    expect(r.wear().disabled).toBe(true);
    expect(r.wear().textContent).toBe('DOWNLOADING… 25%');
    expect(r.line()).toContain('then the room loads again with the new skin');
  });

  it('kept: WEAR loads the room again; worn, BACK TO MESHY SKIN', () => {
    const r = room({ kept: 'all', haveBytes: 24 * 1048576 });
    expect(r.wear().textContent).toBe('WEAR NEW SKIN · loads the room again');
    r.set({ loading: true });
    expect(r.wear().textContent).toBe('LOADING THE NEW SKIN…');
    expect(r.wear().disabled).toBe(true);
    r.set({ loading: false, worn: true });
    expect(r.wear().textContent).toBe('BACK TO MESHY SKIN · loads the room again');
    expect(r.line()).toContain("Meshy's body is not loaded");
    expect(r.bar().style.display).toBe('none');
    r.wear().click();
    expect(r.asked).toEqual(['meshy']);
  });

  it('after an open that never stood, it says the room fell back to Meshy', () => {
    const r = room({ kept: 'all', fellBack: true });
    expect(r.line()).toContain('did not finish opening last time');
    expect(r.wear().textContent).toBe('WEAR NEW SKIN · loads the room again');
  });
});

