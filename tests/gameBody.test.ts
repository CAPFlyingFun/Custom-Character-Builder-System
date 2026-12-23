// @vitest-environment jsdom
/**
 * GAME BODY (Phase B): SETTINGS' card that draws her as a game does -- FULL, 20K, 8K at once, not kept, offered on the
 * female and the male base models -- and the region round her opening where her own skin and her opening are drawn in the game
 * skin's place (src/sarahlab/gameSkin/openingHole.ts), told by the same test on both sides.
 */
import { describe, expect, it, vi } from 'vitest';
import { GRAPHICS_DEFAULT, graphicsInForce } from '../src/sarahlab/graphicsSettings';
import { GAME_BODIES, SETTINGS_ACTION, SETTINGS_FIELD, settingsPanel, type GameBody } from '../src/sarahlab/settingsPanel';
import { holeFrame, HOLE_MIDDLE, inOpeningHole, OPENING_HOLE, OPENING_HOLE_GLSL, openingHole } from '../src/sarahlab/gameSkin/openingHole';
import { BIRTH_AREA } from '../src/sarahlab/birthArea';
import type { SkinDevice } from '../src/sarahlab/skinChoice';

const pc: SkinDevice = { asked: null, measuring: false, coarse: false, fine: true, width: 2560, height: 1440, ratio: 1 };

function room(offered = true, withGame = true) {
  let asked: GameBody = 'full', offer = offered;
  const set = vi.fn((b: GameBody) => { asked = b; });
  const panel = settingsPanel(document, {
    settings: () => GRAPHICS_DEFAULT, inForce: () => graphicsInForce(GRAPHICS_DEFAULT, pc), wouldBe: (g) => graphicsInForce(g, pc),
    change: () => {}, apply: () => {}, theme: () => 'light', setTheme: () => {},
    deviceLine: () => '', notice: () => '', skinLine: () => '', version: '0.9.81',
    gameBody: withGame ? { asked: () => asked, set, offered: () => offer, line: () => `drawn: ${asked}` } : undefined,
  });
  const button = (id: GameBody) => panel.element.querySelector<HTMLButtonElement>(`[data-action="${SETTINGS_ACTION.gameBody}${id}"]`)!;
  return { panel, button, set, line: () => panel.element.querySelector<HTMLElement>(`[data-field="${SETTINGS_FIELD.gameBody}"]`)!, offer: (v: boolean) => { offer = v; panel.refresh(); } };
}
const on = (b: HTMLButtonElement) => b.getAttribute('aria-pressed') === 'true';

describe('GAME BODY in SETTINGS', () => {
  it('offers her own skin, the 20k, the 8k and our own skin, FULL pressed as the room opens', () => {
    const r = room();
    expect(GAME_BODIES.map((g) => g[0])).toEqual(['full', '20k', '8k', 'own']);
    expect(on(r.button('full'))).toBe(true);
    expect(on(r.button('20k')) || on(r.button('8k'))).toBe(false);
    expect(r.line().textContent).toBe('drawn: full');
  });

  it('a press asks the room for that body at once, and shows it pressed', () => {
    const r = room();
    r.button('8k').click();
    expect(r.set).toHaveBeenCalledWith('8k');
    expect(on(r.button('8k'))).toBe(true);
    expect(on(r.button('full'))).toBe(false);
    expect(r.line().textContent).toBe('drawn: 8k');
    r.button('full').click();
    expect(r.set).toHaveBeenLastCalledWith('full');
  });

  it('until the body is in only FULL can be pressed, and the card says why', () => {
    const r = room(false);
    expect(r.button('20k').disabled).toBe(true);
    expect(r.button('8k').disabled).toBe(true);
    expect(r.button('full').disabled).toBe(false);
    expect(r.line().textContent).toContain('once the body is in');
    r.offer(true);
    expect(r.button('8k').disabled).toBe(false);
  });

  it('hides a chip the body has not got (OWN is hers alone)', () => {
    let asked: GameBody = 'full';
    const panel = settingsPanel(document, {
      settings: () => GRAPHICS_DEFAULT, inForce: () => graphicsInForce(GRAPHICS_DEFAULT, pc), wouldBe: (g) => graphicsInForce(g, pc),
      change: () => {}, apply: () => {}, theme: () => 'light', setTheme: () => {},
      deviceLine: () => '', notice: () => '', skinLine: () => '', version: '0.9.95',
      gameBody: { asked: () => asked, set: (b) => { asked = b; }, offered: () => true, line: () => '', offers: (b) => b !== 'own' },
    });
    panel.refresh();
    const chip = (id: GameBody) => panel.element.querySelector<HTMLButtonElement>(`[data-action="${SETTINGS_ACTION.gameBody}${id}"]`)!;
    expect(chip('own').style.display).toBe('none');
    expect(chip('20k').style.display).toBe('');
  });

  it('is not shown where the room gives it no hooks', () => {
    const r = room(true, false);
    const card = r.line().closest('.sl-card') as HTMLElement;
    expect(card.style.display).toBe('none');
  });
});

describe('the region round her opening', () => {
  // a stand-in for her crotch: points on a cylinder round the middle her cleft runs round, across her
  const centre = { y: 0.85, z: -0.03 };
  const at = (x: number, angDeg: number, r: number) => { const a = HOLE_MIDDLE + (angDeg * Math.PI) / 180; return [x, centre.y - r * Math.cos(a), centre.z + r * Math.sin(a)]; };

  it('lays a point out as her opening is laid: across her, round her cleft from its middle, out from it', () => {
    const p = at(0.02, 30, 0.05), f = holeFrame(p[0], p[1], p[2], centre);
    expect(f[0]).toBeCloseTo(0.02, 9);
    expect(f[1]).toBeCloseTo(BIRTH_AREA.centreUp * (30 * Math.PI) / 180, 9);
    expect(f[2]).toBeCloseTo(0.05, 9);
    // round past straight back it does not jump: the angle is taken from her cleft's middle
    const q = at(0, -170, 0.05), g = holeFrame(q[0], q[1], q[2], centre);
    expect(g[1]).toBeCloseTo(BIRTH_AREA.centreUp * (-170 * Math.PI) / 180, 9);
  });

  it('holds all of the area and the margin round it, and nothing far from it', () => {
    const pts: number[] = [], area: number[] = [];
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const p = at(-0.04 + 0.01 * i, -60 + 15 * j, 0.045 + 0.002 * j); pts.push(...p); }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const a = i * 9 + j; area.push(a, a + 9, a + 1, a + 1, a + 9, a + 10); }
    const h = openingHole(pts, area, centre)!;
    for (let k = 0; k < pts.length / 3; k++) expect(inOpeningHole(h, pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2])).toBe(true);
    // the margin: a little past its edge across her, still in; past the margin, out
    const m = OPENING_HOLE.margin;
    let p = at(0.04 + m / 2, 0, 0.05); expect(inOpeningHole(h, p[0], p[1], p[2])).toBe(true);
    p = at(0.04 + m * 1.5, 0, 0.05); expect(inOpeningHole(h, p[0], p[1], p[2])).toBe(false);
    // her head and her knee are not in it
    expect(inOpeningHole(h, 0, 1.6, 0.05)).toBe(false);
    expect(inOpeningHole(h, 0.1, 0.5, 0.02)).toBe(false);
    expect(openingHole(pts, [], centre)).toBeNull();
    // her own skin is drawn a little past it, under the game skin: the two overlap there
    p = at(0.04 + m + OPENING_HOLE.overlap / 2, 0, 0.05);
    expect(inOpeningHole(h, p[0], p[1], p[2])).toBe(false);
    expect(inOpeningHole(h, p[0], p[1], p[2], OPENING_HOLE.overlap)).toBe(true);
  });

  it('the shader tells the same region (its lines say the same test)', () => {
    expect(OPENING_HOLE_GLSL).toContain('bool gameHoleIn(vec3 place, float grow)');
    expect(OPENING_HOLE_GLSL).toContain('atan(dz, -dy)');
  });
});
