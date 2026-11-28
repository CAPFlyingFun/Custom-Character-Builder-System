import { describe, expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { unpackImport } from '../src/sarahlab/characterExport';
import { importBook, sanitizeBook, type CharacterBook } from '../src/sarahlab/characterSaves';
import { DEFAULT_CHOICE } from '../src/sarahlab/fabricLibrary';
import { BODY_CONTROLS, defaultBodyShape, serializeShape } from '../src/actor/bodyShape';
import { COVERAGE_TEMPLATES } from '../src/sarahlab/paintTemplates';
import {
  GAME_CHARACTER_FORMAT, fileStem, gameCharacter, gameCharacterText, packGameExport, recipeOf, type GameCharacter,
} from '../src/sarahlab/gameExport';

// Joshua, 2026-11-28: "how to export more for game including TRADDOMIUM, BE, GDM, and all future games the ability for easy
// export looks and stats"
const BUILDER = { version: '9.9.9', commit: 'abc1234', site: 'https://example.invalid/' };
const IMG = '0123456789abcdef';
const shape = serializeShape({ ...defaultBodyShape(), bellyHeight: 1.5 });
const body = (model: string, bump: number) => ({ model, bump, shape, refine: false, random: {}, pregnancy: { pregnant: model === 'v2-body', week: null, weekAtBump: null, firstWeekBump: null, deliveryBump: null, deliveryWeek: null } });
const leggings = { choice: { ...DEFAULT_CHOICE, fabric: { family: 'athletic', colour: 3 } }, detail: { nipple: 0, navel: 0 }, template: { id: 'leggingsHigh', params: COVERAGE_TEMPLATES.find((t) => t.id === 'leggingsHigh')!.params }, mask: '' };
const tee = { choice: { ...DEFAULT_CHOICE, fabric: { family: 'jersey', colour: 0, tint: '#AA2233', image: IMG }, match: false, trim: { family: 'flat', colour: 5 } }, detail: { nipple: 0, navel: 0 }, template: { id: 'teeV', params: COVERAGE_TEMPLATES.find((t) => t.id === 'teeV')!.params }, mask: '' };
const clothes = { outfit: 'painted V-neck tee + leggings', shirtLength: 0, layers: [leggings, tee], garments: {}, off: ['skirt'], shoes: 'none' };
const book: CharacterBook = sanitizeBook({
  version: 1,
  characters: [
    { name: 'Kimberly Smith - NP', savedAt: '2026-11-28T00:00:00Z', body: body('v2-body', 73), clothes, thumb: 'data:image/jpeg;base64,/9j/AAEC' },
    { name: 'Lena', savedAt: 't', body: body('v2-body', 0), clothes: { basedOn: 'Blue set', overrides: { layers: [], garments: {}, shirtLength: null } } },
    { name: 'Lost', savedAt: 't', body: null, clothes: { basedOn: 'Gone set', overrides: { layers: [], garments: {}, shirtLength: null } } },
    { name: 'John', savedAt: 't', body: body('male-base', 0), clothes: null },
  ],
  outfits: [{ name: 'Blue set', savedAt: 't', clothes: { ...clothes, layers: [leggings] } }],
});
const of = (name: string): GameCharacter => gameCharacter(book, book.characters.find((c) => c.name === name)!, BUILDER, { pictureFile: (id) => `pictures/${id}.jpg` });

describe('a character written out for a game (gameExport.ts)', () => {
  it('says which builder made it, and its format', () => {
    const k = of('Kimberly Smith - NP');
    expect(k.format).toBe(GAME_CHARACTER_FORMAT);
    expect(k.version).toBe(1);
    expect(k.builder).toEqual(BUILDER);
    expect(k.problems).toEqual([]);
  });
  it('gives every body control with its value, unit and range', () => {
    const k = of('Kimberly Smith - NP');
    expect(k.body?.sex).toBe('female');
    expect(k.body?.belly).toEqual({ percent: 73, size: 73 });
    expect(Object.keys(k.body!.controls)).toHaveLength(BODY_CONTROLS.length);
    const h = k.body!.controls.bellyHeight, def = BODY_CONTROLS.find((c) => c.key === 'bellyHeight')!;
    expect(h.value).toBe(1.5);
    expect(h).toMatchObject({ unit: def.unit, approved: def.fallback, min: def.min, max: def.max });
    expect(of('John').body?.sex).toBe('male');
  });
  it('writes her clothes out top first, each with its template, sliders and fabric resolved to a colour', () => {
    const c = of('Kimberly Smith - NP').clothes!;
    expect(c.outfit).toBe('painted V-neck tee + leggings');
    expect(c.outfitKnown).toBe(true);
    expect(c.basedOn).toBeNull();
    expect(c.takenOff).toEqual(['skirt']);
    expect(c.shoes).toBe('none');
    expect(c.pieces.map((p) => [p.order, p.slot, p.template, p.kind])).toEqual([[1, 1, 'teeV', 'top'], [2, 0, 'leggingsHigh', 'bottom']]);
    const t = c.pieces[0];
    expect(t.fabric).toMatchObject({ family: 'jersey', hex: '#aa2233', custom: true, picture: `pictures/${IMG}.jpg` });
    expect(t.edging).toMatchObject({ family: 'flat', custom: false, colour: expect.any(String), hex: expect.stringMatching(/^#[0-9a-f]{6}$/) });
    expect(Object.keys(t.sliders).length).toBeGreaterThan(0);
    for (const s of Object.values(t.sliders)) { expect(s.value).toBeGreaterThanOrEqual(s.min - 1e-9); expect(s.value).toBeLessThanOrEqual(s.max + 1e-9); }
    expect(c.pieces[1].edging).toBe('match');
  });
  it('resolves clothes based on a shared outfit, and says so when that outfit is missing', () => {
    const l = of('Lena');
    expect(l.clothes?.basedOn).toBe('Blue set');
    expect(l.clothes?.pieces.map((p) => p.template)).toEqual(['leggingsHigh']);
    expect(l.recipe.outfits.map((o) => o.name)).toEqual(['Blue set']);
    const lost = of('Lost');
    expect(lost.clothes).toBeNull();
    expect(lost.problems[0]).toMatch(/Gone set/);
  });
  it('gives her lungs, heart and pregnancy as numbers, and none of a pregnancy for him', () => {
    const k = of('Kimberly Smith - NP').stats!;
    expect(k.atRest.breathsPerMinute).toBeGreaterThan(10);
    expect(k.hardest.airLPerMin).toBeGreaterThan(k.atRest.airLPerMin);
    expect(k.hardest.heartPerMinute).toBeGreaterThan(k.atRest.heartPerMinute);
    expect(k.pregnancy?.asSaved.pregnant).toBe(true);
    expect(k.pregnancy?.inForce.weekNow).toBeGreaterThan(12);
    expect(of('John').stats?.pregnancy).toBeNull();
    expect(of('John').stats?.heart.restPerMinute).toBe(65);
  });
  it('carries the builder\'s own save of her, which IMPORT reads as a book', () => {
    const k = of('Kimberly Smith - NP');
    expect(recipeOf(JSON.parse(gameCharacterText(k)))).toEqual(k.recipe);
    const back = importBook(gameCharacterText(k));
    expect(back?.characters.map((c) => c.name)).toEqual(['Kimberly Smith - NP']);
    expect(back?.characters[0]).toEqual(book.characters[0]);
  });
  it('packs a zip: the book, a game file and card for each, a README and the pictures', () => {
    const out = packGameExport(book, [{ id: IMG, type: 'image/jpeg', bytes: new Uint8Array([0xff, 0xd8, 1]) }], 'characters', BUILDER);
    expect(out.name).toBe('characters.zip');
    const files = unzipSync(out.data);
    expect(Object.keys(files).sort()).toEqual(['README.txt', 'characters.json', 'game/john.json', 'game/kimberly-smith-np.jpg', 'game/kimberly-smith-np.json', 'game/lena.json', 'game/lost.json', `pictures/${IMG}.jpg`].sort());
    const k = JSON.parse(strFromU8(files['game/kimberly-smith-np.json'])) as GameCharacter;
    expect(k.picture).toBe('game/kimberly-smith-np.jpg');
    expect(k.clothes?.pieces[0].fabric?.picture).toBe(`pictures/${IMG}.jpg`);
    // (the builder's IMPORT reads the zip as it read one before: its characters.json)
    expect(importBook(unpackImport(out.data)!.text)?.characters).toHaveLength(4);
  });
  it('names files plainly', () => {
    expect(fileStem('Kimberly Smith - NP')).toBe('kimberly-smith-np');
    expect(fileStem('***')).toBe('character');
  });
});
