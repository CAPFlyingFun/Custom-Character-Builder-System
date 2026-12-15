// @vitest-environment jsdom
/**
 * THE FINISH AND ACCENTS CONTROLS (src/sarahlab/accentPanel.ts): every change reaches the hook at once as a NEW frozen
 * value (what `piece()` gave is never touched); one accent open at a time; REMOVE asks twice; ADD stops at
 * MAX_ACCENTS; PIPING only where the piece has edges; a cloth garment gets FINISH alone; every button 32 px at least.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACCENT_ACTION as A, ACCENT_FIELD as F, accentPanel, aroundWords, contrastingColour, type AccentPanel, type AccentPiece } from '../src/sarahlab/accentPanel';
import { ACCENT_PRESETS, ACCENT_RANGE, LEG_LINE, MAX_ACCENTS, accentPreset, type Accent, type Finish } from '../src/sarahlab/accents';
import { SWATCH_HEX } from '../src/sarahlab/fabricLibrary';

const legStripe = accentPreset('legStripe')!;
const panels: AccentPanel[] = [];
afterEach(() => { for (const p of panels.splice(0)) p.dispose(); document.body.replaceChildren(); vi.useRealTimers(); });

function setup(init: Partial<AccentPiece> = {}) {
  const piece: AccentPiece = { finish: {}, accents: [], familyGloss: 0.28, edges: [], takesAccents: true, ...init };
  const setFinish = vi.fn<(f: Finish) => void>();
  const setAccents = vi.fn<(l: readonly Accent[]) => void>();
  let current: AccentPiece | null = piece;
  const panel = accentPanel(document, { piece: () => current, setFinish, setAccents });
  panels.push(panel);
  document.body.appendChild(panel.element);
  const root = panel.element;
  return { panel, root, piece, setFinish, setAccents, set: (p: AccentPiece | null) => { current = p; panel.draw(); } };
}
const act = (root: HTMLElement, a: string) => root.querySelector<HTMLButtonElement>(`[data-action="${a}"]`)!;
const click = (root: HTMLElement, a: string) => act(root, a).click();
const line = (root: HTMLElement, f: string) => root.querySelector<HTMLElement>(`[data-field="${f}"]`)!;
const input = (root: HTMLElement, f: string) => root.querySelector<HTMLInputElement>(`[data-field="${f}"] + input`)!;
function drag(root: HTMLElement, f: string, v: number) { const i = input(root, f); i.value = String(v); i.dispatchEvent(new Event('input', { bubbles: true })); }
const last = <T,>(m: { mock: { calls: T[][] } }): T => m.mock.calls[m.mock.calls.length - 1][0];
/** a panel with one LEG STRIPE already open */
function withStripe(extra: Partial<AccentPiece> = {}) {
  const s = setup({ accents: [legStripe], ...extra });
  click(s.root, A.open(0));
  return s;
}

describe('FINISH', () => {
  it('shows the fabric\'s own gloss with AUTO lit while none is set', () => {
    const { root } = setup();
    expect(line(root, F.gloss).textContent).toBe("GLOSS · 28% (fabric's own)");
    expect(act(root, A.glossAuto).getAttribute('aria-pressed')).toBe('true');
    expect(input(root, F.gloss).value).toBe('0.28');
  });
  it('moving GLOSS sets it, AUTO puts it back to unset', () => {
    const s = setup();
    drag(s.root, F.gloss, 0.6);
    expect(last(s.setFinish)).toEqual({ gloss: 0.6 });
    expect(line(s.root, F.gloss).textContent).toBe('GLOSS · 60%');
    s.set({ ...s.piece, finish: { gloss: 0.6, metal: 0.2 } });
    expect(act(s.root, A.glossAuto).getAttribute('aria-pressed')).toBe('false');
    click(s.root, A.glossAuto);
    expect(last(s.setFinish)).toEqual({ metal: 0.2 });
    expect('gloss' in last(s.setFinish)).toBe(false);
  });
  it('METAL and SHIMMER set their own numbers and keep the others', () => {
    const s = setup({ finish: { gloss: 0.5 } });
    drag(s.root, F.metal, 0.4);
    expect(last(s.setFinish)).toEqual({ gloss: 0.5, metal: 0.4 });
    drag(s.root, F.shimmer, 1);
    expect(last(s.setFinish)).toEqual({ gloss: 0.5, shimmer: 1 });
    expect(Object.isFrozen(last(s.setFinish))).toBe(true);
  });
  it('shows nothing with no piece', () => {
    const s = setup();
    s.set(null);
    expect(s.root.childElementCount).toBe(0);
  });
});

describe('STRIPES & PANELS', () => {
  it('offers the presets grouped, and adding a LEG STRIPE reports the preset and opens it', () => {
    const s = setup();
    for (const g of ['LINES', 'BANDS', 'PANELS', 'BODY PARTS']) expect(s.root.textContent).toContain(g);
    click(s.root, A.add('legStripe'));
    const list = last(s.setAccents);
    expect(list).toHaveLength(1);
    expect(list[0]).toEqual(legStripe);
    expect(Object.isFrozen(list)).toBe(true);
    // it opened (the room keeps what it is told: the same list comes back)
    s.set({ ...s.piece, accents: list });
    expect(input(s.root, F.slider(0, 'widthCm'))).toBeTruthy();
  });
  it('a second accent takes a colour that contrasts the last one', () => {
    const s = setup({ accents: [legStripe] });
    click(s.root, A.add('kneeRing'));
    const list = last(s.setAccents);
    expect(list).toHaveLength(2);
    expect(list[0]).toBe(legStripe);
    expect(list[1].colour).toBe(contrastingColour(legStripe.colour));
    expect(list[1].colour).not.toBe(legStripe.colour);
  });
  it('one row opens at a time', () => {
    const s = setup({ accents: [legStripe, accentPreset('kneeRing')!] });
    click(s.root, A.open(0));
    expect(input(s.root, F.slider(0, 'widthCm'))).toBeTruthy();
    click(s.root, A.open(1));
    expect(input(s.root, F.slider(0, 'widthCm'))).toBeNull();
    expect(input(s.root, F.slider(1, 'widthCm'))).toBeTruthy();
    click(s.root, A.open(1));
    expect(input(s.root, F.slider(1, 'widthCm'))).toBeNull();
  });
  it('the row says its number, name and colour', () => {
    const s = setup({ accents: [legStripe] });
    expect(line(s.root, F.summary(0)).textContent).toBe('1 · LEG STRIPE · red');
  });
  it('moving WIDTH reports a new array and leaves the one it was given alone', () => {
    const s = withStripe();
    const before = s.piece.accents;
    drag(s.root, F.slider(0, 'widthCm'), 4.5);
    const list = last(s.setAccents);
    expect(list).not.toBe(before);
    expect(list[0].widthCm).toBe(4.5);
    expect(list[0].from).toBe(legStripe.from);
    expect(before[0].widthCm).toBe(2.5);
    expect(legStripe.widthCm).toBe(2.5);
    expect(Object.isFrozen(list) && Object.isFrozen(list[0])).toBe(true);
    expect(line(s.root, F.slider(0, 'widthCm')).textContent).toBe('WIDTH · 4.5 cm');
  });
  it('the stripe\'s sliders use the ranges, along by its part, and say where round is in words', () => {
    const s = withStripe();
    const a = input(s.root, F.slider(0, 'around')), f = input(s.root, F.slider(0, 'from'));
    expect([a.min, a.max]).toEqual([String(ACCENT_RANGE.around.min), String(ACCENT_RANGE.around.max)]);
    expect([f.min, f.max]).toEqual([String(ACCENT_RANGE.along.leg.min), String(ACCENT_RANGE.along.leg.max)]);
    expect(line(s.root, F.slider(0, 'around')).textContent).toContain('side');
    expect(aroundWords(0, 'trunk')).toBe('front');
    expect(aroundWords(180, 'leg')).toBe('back');
    expect(aroundWords(-90, 'leg')).toBe('inner side');
    for (const n of ['aroundEnd', 'to']) expect(input(s.root, F.slider(0, n))).toBeTruthy();
  });
  it('each kind shows the sliders it reads', () => {
    const names = (id: string) => {
      const s = setup({ accents: [accentPreset(id)!], edges: ['neck', 'hem'] });
      click(s.root, A.open(0));
      return Array.from(s.root.querySelectorAll('[data-field^="accent-0-"]')).map((e) => (e as HTMLElement).dataset.field!.slice(9)).filter((n) => !n.startsWith('finish'));
    };
    expect(names('kneeRing')).toEqual(['from', 'widthCm']);
    expect(names('sidePanel')).toEqual(['around', 'aroundEnd', 'from', 'to', 'cornerCm']);
    expect(names('cups')).toEqual(['widthCm']);
    expect(names('piping')).toEqual(['insetCm', 'widthCm']);
    expect(names('twoTone')).toEqual(['from']);
    expect(names('legStripe')).toEqual(['around', 'aroundEnd', 'from', 'to', 'widthCm']);
    expect(names('legLine')).toEqual(['line-outer', 'line-front', 'line-inner', 'line-back', 'widthCm']);
  });
  it('a LEG LINE: its row is named so, and each of its four heights is moved on its own, the others kept', () => {
    const s = setup({ accents: [accentPreset('legLine')!] }); click(s.root, A.open(0));
    expect(line(s.root, F.summary(0)).textContent).toMatch(/^1 · LEG LINE · /);
    expect(line(s.root, F.slider(0, 'line-inner')).textContent).toBe(`CROTCH (INSIDE) · ${LEG_LINE.inner.toFixed(2)} along`);
    const h = input(s.root, F.slider(0, 'line-back'));
    expect([h.min, h.max]).toEqual([String(ACCENT_RANGE.line.min), String(ACCENT_RANGE.line.max)]);
    drag(s.root, F.slider(0, 'line-back'), 0.12);
    const got = last(s.setAccents)[0];
    expect(got.line).toEqual({ ...LEG_LINE, back: 0.12 });
    expect(Object.isFrozen(got.line)).toBe(true);
    expect(s.piece.accents[0].line).toEqual(LEG_LINE);
  });
  it('a panel\'s HALF WIDTH runs 2 to 180', () => {
    const s = setup({ accents: [accentPreset('sidePanel')!] }); click(s.root, A.open(0));
    const h = input(s.root, F.slider(0, 'aroundEnd'));
    expect([h.min, h.max]).toEqual(['2', '180']);
  });
  it('SIDES L, then BOTH again', () => {
    const s = withStripe();
    click(s.root, A.sides(0, 'L'));
    expect(last(s.setAccents)[0].sides).toBe('L');
    click(s.root, A.sides(0, 'both'));
    expect(last(s.setAccents)[0].sides).toBe('both');
  });
  it('a colour swatch sets the colour; the custom picker sets one after 120 ms', () => {
    vi.useFakeTimers();
    const s = withStripe();
    click(s.root, A.colour(0, 14));
    expect(last(s.setAccents)[0].colour).toBe(SWATCH_HEX.flat[14]);
    const pick = s.root.querySelector<HTMLInputElement>(`[data-action="${A.colourCustom(0)}"] input`)!;
    pick.value = '#123456'; pick.dispatchEvent(new Event('input'));
    const n = s.setAccents.mock.calls.length;
    vi.advanceTimersByTime(130);
    expect(s.setAccents.mock.calls.length).toBe(n + 1);
    expect(last(s.setAccents)[0].colour).toBe('#123456');
  });
  it('BORDER on, with a width, and NONE puts it back', () => {
    const s = withStripe();
    expect(input(s.root, F.slider(0, 'borderCm'))).toBeNull();
    click(s.root, A.border(0, 4));
    expect(last(s.setAccents)[0].border).toBe(SWATCH_HEX.flat[4]);
    s.set({ ...s.piece, accents: [{ ...legStripe, border: '#121216' }] });
    drag(s.root, F.slider(0, 'borderCm'), 0.8);
    expect(last(s.setAccents)[0].borderCm).toBe(0.8);
    click(s.root, A.border(0, 'none'));
    expect(last(s.setAccents)[0].border).toBeNull();
  });
  it('its own FINISH: moving sets it, PIECE\'S clears it', () => {
    const s = withStripe();
    drag(s.root, F.finish(0, 'gloss'), 0.9);
    expect(last(s.setAccents)[0].finish).toEqual({ gloss: 0.9 });
    s.set({ ...s.piece, accents: [{ ...legStripe, finish: { gloss: 0.9, metal: 1 } }] });
    click(s.root, A.finishAuto(0, 'gloss'));
    expect(last(s.setAccents)[0].finish).toEqual({ metal: 1 });
  });
  it('▲ and ▼ swap neighbours and do nothing at the ends', () => {
    const ring = accentPreset('kneeRing')!;
    const s = setup({ accents: [legStripe, ring] });
    click(s.root, A.open(0));
    click(s.root, A.down(0));
    expect(last(s.setAccents)).toEqual([ring, legStripe]);
    s.setAccents.mockClear();
    click(s.root, A.up(1));
    expect(last(s.setAccents)).toEqual([ring, legStripe]);
    s.setAccents.mockClear();
    s.set({ ...s.piece, accents: [legStripe, ring] });
    if (!act(s.root, A.up(0))) click(s.root, A.open(0));
    click(s.root, A.up(0));
    expect(s.setAccents).not.toHaveBeenCalled();
  });
  it('REMOVE asks twice', () => {
    const s = withStripe();
    click(s.root, A.remove(0));
    expect(s.setAccents).not.toHaveBeenCalled();
    expect(act(s.root, A.remove(0)).textContent).toBe('REMOVE? TAP AGAIN');
    click(s.root, A.remove(0));
    expect(last(s.setAccents)).toEqual([]);
  });
  it('an armed REMOVE lets go after a few seconds', () => {
    vi.useFakeTimers();
    const s = withStripe();
    click(s.root, A.remove(0));
    vi.advanceTimersByTime(3100);
    expect(act(s.root, A.remove(0)).textContent).toBe('REMOVE');
  });
  it('TWO-TONE\'s ARMS TOO toggles', () => {
    const s = setup({ accents: [accentPreset('twoTone')!] }); click(s.root, A.open(0));
    click(s.root, A.arms(0));
    expect(last(s.setAccents)[0].arms).toBe(false);
  });
  it('MAX_ACCENTS disables ADD and says why', () => {
    const s = setup({ accents: Array.from({ length: MAX_ACCENTS }, () => legStripe) });
    for (const p of ACCENT_PRESETS) if (p.accent.kind !== 'piping') expect(act(s.root, A.add(p.id)).disabled).toBe(true);
    click(s.root, A.add('legStripe'));
    expect(s.setAccents).not.toHaveBeenCalled();
    expect(line(s.root, F.note).textContent).toContain(String(MAX_ACCENTS));
    const one = setup({ accents: [legStripe] });
    expect(act(one.root, A.add('legStripe')).disabled).toBe(false);
  });
});

describe('PIPING', () => {
  it('is hidden when the piece has no edges', () => {
    const { root } = setup({ edges: [] });
    expect(act(root, A.add('piping'))).toBeNull();
    expect(root.textContent).not.toContain('PIPING FOLLOWS');
  });
  it('offers only the given edges, and adds on the one picked', () => {
    const s = setup({ edges: ['neck', 'hem'] });
    expect(act(s.root, A.pipingEdge('neck'))).toBeTruthy();
    expect(act(s.root, A.pipingEdge('hem'))).toBeTruthy();
    expect(act(s.root, A.pipingEdge('waist'))).toBeNull();
    click(s.root, A.pipingEdge('hem'));
    click(s.root, A.add('piping'));
    expect(last(s.setAccents)[0]).toMatchObject({ kind: 'piping', edge: 'hem' });
    s.set({ ...s.piece, accents: last(s.setAccents) });
    expect(act(s.root, A.edge(0, 'neck'))).toBeTruthy();
    expect(act(s.root, A.edge(0, 'sleeve'))).toBeNull();
    click(s.root, A.edge(0, 'neck'));
    expect(last(s.setAccents)[0].edge).toBe('neck');
  });
});

describe('a cloth garment', () => {
  it('shows FINISH only', () => {
    const { root } = setup({ takesAccents: false });
    expect(line(root, F.gloss)).toBeTruthy();
    expect(root.textContent).not.toContain('STRIPES & PANELS');
    expect(act(root, A.add('legStripe'))).toBeNull();
  });
});

describe('touch', () => {
  it('every button and swatch is at least 32 px tall, the room\'s own tokens are used, and pointers stay inside', () => {
    const s = withStripe({ edges: ['neck'] });
    click(s.root, A.border(0, 2));
    const all = Array.from(s.root.querySelectorAll<HTMLElement>('button, label[data-action]'));
    expect(all.length).toBeGreaterThan(40);
    for (const b of all) expect(parseInt(b.style.minHeight, 10), b.dataset.action).toBeGreaterThanOrEqual(32);
    const seen = vi.fn(); document.addEventListener('pointerdown', seen);
    s.root.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(seen).not.toHaveBeenCalled();
    document.removeEventListener('pointerdown', seen);
  });
  it('dispose removes the element and its timers', () => {
    vi.useFakeTimers();
    const s = withStripe();
    const pick = s.root.querySelector<HTMLInputElement>(`[data-action="${A.colourCustom(0)}"] input`)!;
    pick.value = '#abcdef'; pick.dispatchEvent(new Event('input'));
    s.panel.dispose();
    const n = s.setAccents.mock.calls.length;
    vi.advanceTimersByTime(500);
    expect(s.setAccents.mock.calls.length).toBe(n);
    expect(document.body.contains(s.root)).toBe(false);
  });
});
