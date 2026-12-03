/**
 * THE ROOM OPENED AND CLOSED IN CODE (leakRoom.html; driven by leak.mjs). Each room is made on its own renderer, drawn
 * until she is shown, then disposed with its renderer and its elements taken off the page -- as another game hosts it.
 * What is left of each closed room is read through WeakRefs (her scene, the room's own object, its controls); the page's
 * own listeners on `document` and `window` are counted as they are added and taken off.
 */
import { Renderer } from '../../src/app/Renderer';
import { createSarahLabScene } from '../../src/sarahlab';

type Listening = { target: EventTarget; type: string; fn: unknown; capture: boolean };
const listening: Listening[] = [];
const capture = (o: boolean | AddEventListenerOptions | undefined) => (typeof o === 'boolean' ? o : !!o?.capture);
const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;
EventTarget.prototype.addEventListener = function (this: EventTarget, type: string, fn: EventListenerOrEventListenerObject | null, o?: boolean | AddEventListenerOptions) {
  if ((this === document || this === window) && fn && !listening.some((l) => l.target === this && l.type === type && l.fn === fn && l.capture === capture(o))) listening.push({ target: this, type, fn, capture: capture(o) });
  return add.call(this, type, fn, o);
};
EventTarget.prototype.removeEventListener = function (this: EventTarget, type: string, fn: EventListenerOrEventListenerObject | null, o?: boolean | EventListenerOptions) {
  const k = listening.findIndex((l) => l.target === this && l.type === type && l.fn === fn && l.capture === capture(o));
  if (k >= 0) listening.splice(k, 1);
  return remove.call(this, type, fn, o);
};

const refs: { round: number; what: string; ref: WeakRef<object> }[] = [];
let round = 0;
let room: { renderer: Renderer; scene: ReturnType<ReturnType<typeof createSarahLabScene>>; host: HTMLElement; ui: HTMLElement; raf: number } | null = null;
const pageListeners = () => listening.map((l) => `${l.target === document ? 'document' : 'window'}:${l.type}${l.capture ? ':capture' : ''}`);
const before = { listeners: [] as string[], bodyChildren: 0 };

async function open(): Promise<Record<string, unknown>> {
  if (room) throw new Error('a room is open');
  round++;
  const host = document.createElement('div'), ui = document.createElement('div');
  host.className = 'room-host'; ui.className = 'room-ui';
  document.body.append(host, ui);
  const renderer = new Renderer(host, { antialias: false, maxPixelRatio: 1 });
  const make = createSarahLabScene(() => ({ onBack: () => {} }) as never);
  const scene = make({ renderer, uiLayer: ui });
  const fit = () => { const { width, height } = renderer.size(); scene.resize(width, height); };
  renderer.onResize(fit); fit();
  const t0 = performance.now();
  await scene.enter();
  let last = performance.now(), elapsed = 0;
  const frame = (now: number) => {
    const rawDt = Math.max(0, (now - last) / 1000); last = now;
    const simDt = Math.min(1 / 20, rawDt); elapsed += simDt;
    scene.update({ rawDt, simDt, elapsed });
    renderer.render(scene.three, scene.camera);
    scene.renderOverlays?.();
    if (room) room.raf = requestAnimationFrame(frame);
  };
  room = { renderer, scene, host, ui, raf: requestAnimationFrame(frame) };
  // (shown: her status line says her body; and a few frames more)
  for (let k = 0; k < 2400; k++) { if ((ui.querySelector('[data-field="sarahlab-status"]') as HTMLElement | null)?.dataset.model === 'v2-body') break; await new Promise((r) => setTimeout(r, 250)); }
  const shown = (ui.querySelector('[data-field="sarahlab-status"]') as HTMLElement | null)?.dataset.model ?? null;
  refs.push({ round, what: 'her scene', ref: new WeakRef(scene.three) }, { round, what: 'the room', ref: new WeakRef(scene) }, { round, what: 'its controls', ref: new WeakRef(ui.firstElementChild ?? ui) });
  return { round, shown, openMs: Math.round(performance.now() - t0), listeners: pageListeners(), bodyChildren: document.body.childElementCount };
}

function close(): Record<string, unknown> {
  if (!room) throw new Error('no room is open');
  const r = room; room = null;
  cancelAnimationFrame(r.raf);
  r.scene.dispose();
  r.renderer.dispose();
  r.host.remove(); r.ui.remove();
  return state();
}

function state(): Record<string, unknown> {
  return {
    rounds: round,
    alive: refs.filter((x) => x.ref.deref()).map((x) => `${x.what} ${x.round}`),
    listeners: pageListeners(), listenersBefore: before.listeners,
    bodyChildren: document.body.childElementCount, bodyChildrenBefore: before.bodyChildren,
    leftOnBody: [...document.body.children].filter((e) => e.tagName !== 'SCRIPT').map((e) => (e as HTMLElement).dataset.role ?? e.className ?? e.tagName),
  };
}

before.listeners = pageListeners(); before.bodyChildren = document.body.childElementCount;
(globalThis as unknown as Record<string, unknown>).__roomLeak = { open, close, state };
