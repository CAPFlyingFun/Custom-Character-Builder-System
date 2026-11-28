import { describe, expect, it } from 'vitest';
import { sanitizeBook, type CharacterBook } from '../src/sarahlab/characterSaves';
import { DEFAULT_CHOICE } from '../src/sarahlab/fabricLibrary';
import { askedOf, dressedProblems, loadProblems, reportLine, type BuilderKnows } from '../src/sarahlab/characterReport';

// Joshua, 2026-11-28, of his Kimberly loaded by PocketForge in the bikini: "It loads the model with bikini on by default…"
const layer = (id: string) => ({ choice: DEFAULT_CHOICE, detail: { nipple: 0, navel: 0 }, template: { id, params: {} }, mask: '' });
const body = (model: string, style?: string) => ({ model, bump: 0, shape: '', refine: false, random: {}, ...(style ? { head: { hair: { style, length: 1, colour: null } } } : {}) });
const book: CharacterBook = sanitizeBook({
  version: 1,
  characters: [
    { name: 'Kim', savedAt: 't', body: body('v2-body'), clothes: { outfit: 'her own set', shirtLength: 0, layers: [layer('leggingsHigh'), layer('teeV')], garments: {} } },
    { name: 'Odd', savedAt: 't', body: body('alien', 'mohawk'), clothes: { outfit: 'his trunks', shirtLength: 0, layers: [layer('cape')], garments: {} } },
    { name: 'Lost', savedAt: 't', body: null, clothes: { basedOn: 'Gone', overrides: { layers: [], garments: {}, shirtLength: null } } },
  ],
  outfits: [],
});
const knows: BuilderKnows = {
  model: (id) => id === 'v2-body' || id === 'male-base',
  outfit: (name, model) => (name === 'her own set' ? 'yes' : name === 'his trunks' ? (model === 'male-base' ? 'yes' : 'not-on-model') : 'unknown'),
  template: (id) => id !== 'cape',
  hair: (id) => id !== 'mohawk',
};
const save = (n: string) => book.characters.find((c) => c.name === n)!;

describe('what a character asked for, and what she was put in (characterReport.ts)', () => {
  it('reads what a save asks for: her body, outfit, each layer and her hair', () => {
    const a = askedOf(book, save('Kim'));
    expect(a).toMatchObject({ name: 'Kim', model: 'v2-body', outfit: 'her own set', basedOn: null });
    expect(a.pieces.slice(0, 2)).toEqual(['leggingsHigh', 'teeV']);
    expect(typeof a.hair).toBe('string');
  });
  it('says before she is put on what this builder has not got', () => {
    expect(loadProblems(book, save('Kim'), knows)).toEqual([]);
    const odd = loadProblems(book, save('Odd'), knows).join(' | ');
    expect(odd).toMatch(/body "alien"/);
    expect(odd).toMatch(/"his trunks" is not offered on her body/);
    expect(odd).toMatch(/piece "cape"/);
    expect(odd).toMatch(/hairstyle "mohawk"/);
    expect(loadProblems(book, save('Lost'), knows)[0]).toMatch(/"Gone", which is not in the book/);
  });
  it('says once she is dressed what she wears that she did not ask for', () => {
    const a = askedOf(book, save('Kim'));
    expect(dressedProblems(a, { model: 'v2-body', outfit: 'her own set', pieces: a.pieces, hair: a.hair })).toEqual([]);
    // (PocketForge's Kimberly: the room's own outfit, her pieces never laid)
    const bikini = dressedProblems(a, { model: 'v2-body', outfit: 'painted athletic bikini', pieces: ['', null], hair: a.hair });
    expect(bikini[0]).toBe('she was saved in "her own set" and wears "painted athletic bikini"');
    expect(bikini).toContain('her layer 1 wears a piece painted by hand where she was saved in "leggingsHigh"');
    expect(bikini).toContain('her layer 2, "teeV", was not put on');
    // (an outfit's former name is the same outfit)
    expect(dressedProblems({ ...a, outfit: 'Sarah · her own set' }, { model: 'v2-body', outfit: 'her own set', pieces: a.pieces, hair: a.hair }, (n) => n.replace('Sarah · ', ''))).toEqual([]);
    expect(dressedProblems(a, { model: 'male-base', outfit: 'her own set', pieces: a.pieces, hair: null })).toHaveLength(2);
  });
  it('says it in one line', () => {
    const a = askedOf(book, save('Kim'));
    expect(reportLine({ name: 'Kim', state: 'loading', ok: false, asked: a, worn: null, problems: [], seconds: 0 })).toBe('Loading Kim…');
    expect(reportLine({ name: 'Kim', state: 'done', ok: true, asked: a, worn: null, problems: [], seconds: 2.25 })).toBe('Loaded Kim as saved (2.3 s).');
    expect(reportLine({ name: 'Kim', state: 'done', ok: false, asked: a, worn: null, problems: ['a', 'b'], seconds: 1 })).toBe('Loaded Kim, but a; b.');
    expect(reportLine({ name: 'Kim', state: 'late', ok: false, asked: a, worn: null, problems: ['the room was still waiting for hair after 90 s'], seconds: 90.2 })).toBe('Still putting Kim on after 90 s: the room was still waiting for hair after 90 s.');
  });
});
