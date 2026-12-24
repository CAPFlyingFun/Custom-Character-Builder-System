/**
 * FILES DOWNLOADED ON PURPOSE AND KEPT ON THE DEVICE, WITH THEIR PROGRESS (Joshua, 2026-12-23, of our own skin on his phone:
 * "It's not downloading the new skin and keeps restarting… can you move to settings with the option to save/download
 * locally or show a loading bar? I think it's my internet connection speed"). Stage 3 of onDevice.ts keeps everything the
 * room can ask for by itself, but not what is fetched only when asked for (keepList.ts `NOT_AHEAD`: the game skins among
 * them): this fetches such files at a press, one at a time, counting the bytes as they come so a bar can be drawn, and
 * puts each in the room's own cache store at the address the room asks for it by -- so the worker answers it from the
 * device from then on (keeper.ts: a file asked for with its revision is answered from what is kept).
 *
 * A file is kept once the whole of it is in; one cut short is not, and a press again starts that file afresh (the files
 * before it stay kept). Its bytes are counted as the browser hands them over -- unpacked, so they add up to the file's own
 * size, which the build knows (`assetBytes`), whatever the server compressed.
 *
 * Pure but for the environment it is handed (`KeepEnv`).
 */
import { AHEAD_HEADER, KEPT_CACHE, keepable } from './keepList';

export interface KeepFile {
  /** the address the room asks for it by (with its revision), absolute */
  readonly url: string;
  /** its size, in bytes (the build's: `assetBytes`) */
  readonly bytes: number;
}

export interface KeepEnv {
  /** The room's cache store, or null where the browser keeps nothing (a private window, no worker in charge). */
  readonly cache: { match(url: string): Promise<unknown>; put(url: string, r: Response): Promise<void> } | null;
  /** The file, past the worker and the browser's own cache. */
  fetch(url: string): Promise<Response>;
}

/** What is kept of `files`, in files and bytes. */
export interface KeptCount { readonly have: number; readonly haveBytes: number; readonly of: number; readonly ofBytes: number }

export async function keptOf(files: readonly KeepFile[], env: Pick<KeepEnv, 'cache'>): Promise<KeptCount> {
  let have = 0, haveBytes = 0;
  const ofBytes = files.reduce((s, f) => s + f.bytes, 0);
  if (env.cache) for (const f of files) {
    let held = false;
    try { held = !!(await env.cache.match(f.url)); } catch { held = false; }
    if (held) { have++; haveBytes += f.bytes; }
  }
  return { have, haveBytes, of: files.length, ofBytes };
}

/**
 * Fetch and keep each of `files` not kept yet, one at a time; `progress` told the bytes in (of all of them) as they come.
 * 'kept' when every file is kept; 'stopped' when one could not be had (`error` says why), or when `stop()` said so.
 */
export async function downloadAndKeep(files: readonly KeepFile[], env: KeepEnv, progress: (haveBytes: number, ofBytes: number) => void, stop: () => boolean = () => false): Promise<{ readonly end: 'kept' | 'stopped'; readonly error?: string }> {
  if (!env.cache) return { end: 'stopped', error: 'this browser keeps nothing here' };
  const ofBytes = files.reduce((s, f) => s + f.bytes, 0);
  let done = 0;
  for (const f of files) {
    let held = false;
    try { held = !!(await env.cache.match(f.url)); } catch { held = false; }
    if (held) { done += f.bytes; progress(done, ofBytes); continue; }
    if (stop()) return { end: 'stopped' };
    try {
      const r = await env.fetch(f.url);
      if (!keepable(r)) throw new Error(`HTTP ${r.status}`);
      const type = r.headers.get('content-type') ?? 'application/octet-stream';
      const chunks: Uint8Array[] = [];
      let got = 0;
      const reader = r.body?.getReader();
      if (reader) {
        for (;;) {
          const { done: end, value } = await reader.read();
          if (end) break;
          if (stop()) { try { await reader.cancel(); } catch { /* gone already */ } return { end: 'stopped' }; }
          chunks.push(value); got += value.byteLength;
          // (never past the file's own size: a server that sends more than the build saw is not counted past it)
          progress(done + Math.min(got, f.bytes), ofBytes);
        }
      } else {
        const whole = new Uint8Array(await r.arrayBuffer());
        chunks.push(whole); got = whole.byteLength;
      }
      // kept as the room would have been handed it: its bytes and its type (not the server's packing, which is undone)
      const all = new Uint8Array(got);
      for (let at = 0, k = 0; k < chunks.length; at += chunks[k].byteLength, k++) all.set(chunks[k], at);
      chunks.length = 0;
      await env.cache.put(f.url, new Response(all, { status: 200, headers: { 'content-type': type } }));
    } catch (error) {
      return { end: 'stopped', error: error instanceof Error ? error.message : String(error) };
    }
    done += f.bytes;
    progress(done, ofBytes);
  }
  return { end: 'kept' };
}

/** The browser's side: the room's cache store where a worker is in charge of the page, and a fetch past both. */
export async function browserKeepEnv(): Promise<KeepEnv> {
  const fetchPast = (url: string) => fetch(url, { headers: { [AHEAD_HEADER]: '1' }, cache: 'no-store' });
  try {
    // (kept with no worker in charge would never be asked for: the room's requests would go to the network)
    const controlled = typeof navigator !== 'undefined' && !!navigator.serviceWorker?.controller;
    if (!controlled || typeof caches === 'undefined') return { cache: null, fetch: fetchPast };
    const store = await caches.open(KEPT_CACHE);
    return { cache: { match: (url) => store.match(url, { ignoreVary: true }), put: (url, r) => store.put(url, r) }, fetch: fetchPast };
  } catch {
    return { cache: null, fetch: fetchPast };
  }
}

/** Megabytes in words, as the room says them. */
export const megabytesOf = (bytes: number): string => `${(bytes / 1048576).toFixed(1)} MB`;
