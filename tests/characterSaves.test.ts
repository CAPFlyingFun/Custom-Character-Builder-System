/**
 * Character saves and RANDOMIZE (Joshua, 2026-10-22): save all / just the body / just the clothes under a name, an
 * outfit library characters can wear and reference, and randomizing within per-control ranges with locks.
 */
import { describe, expect, it } from 'vitest';
import { NO_RULES, isLocked, randomize, ruleFor, sanitizeRules, withGroupLock, withRule, type RandomSpec } from '../src/actor/bodyRandom';
import {
  AUTO_DETAIL, EMPTY_BOOK, clothesFor, exportBook, holds, importBook, mergeBooks, removeFrom, resolveClothes, sameClothes, saveInto, saveOutfit, type SavedBody, type SavedClothes,
  maleNavelOf,
} from '../src/sarahlab/characterSaves';
import { COVERAGE_TEMPLATES, pieceKind } from '../src/sarahlab/paintTemplates';
import { BODY_RANDOM_SPECS } from '../src/sarahlab/sarahLabTool';

const spec = (key: string, group: string, min = 0, max = 100, step = 1): RandomSpec => ({ key, group, min, max, step, defaultMin: min, defaultMax: max });
/** A seeded random source, so every run picks the same numbers. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

describe('RANDOMIZE within ranges, with locks', () => {
  const specs = [spec('bump', 'belly', 0, 200), spec('bellyWidth', 'belly', -15, 15), spec('breastWidth', 'breasts', -25, 25), spec('breastDepth', 'breasts', -25, 25)];
  const values = { bump: 90, bellyWidth: 3, breastWidth: 5, breastDepth: -4 };

  it('picks every unlocked control inside its own range, on its step', () => {
    // Lena: belly 0-40%, breast width 10-20
    let rules = withRule(NO_RULES, specs[0], { min: 0, max: 40 });
    rules = withRule(rules, specs[2], { min: 10, max: 20 });
    const rnd = seeded(7);
    for (let n = 0; n < 200; n++) {
      const v = randomize(values, specs, rules, rnd);
      expect(v.bump).toBeGreaterThanOrEqual(0); expect(v.bump).toBeLessThanOrEqual(40); expect(Number.isInteger(v.bump)).toBe(true);
      expect(v.breastWidth).toBeGreaterThanOrEqual(10); expect(v.breastWidth).toBeLessThanOrEqual(20);
      expect(Math.abs(v.bellyWidth)).toBeLessThanOrEqual(15);
    }
  });
  it('keeps a locked control exactly, and a group lock holds the whole group without forgetting the fine locks', () => {
    let rules = withRule(NO_RULES, specs[3], { locked: true });
    const v = randomize(values, specs, rules, seeded(3));
    expect(v.breastDepth).toBe(-4);
    rules = withGroupLock(rules, 'belly', true);
    const w = randomize(values, specs, rules, seeded(4));
    expect(w.bump).toBe(90); expect(w.bellyWidth).toBe(3); expect(w.breastDepth).toBe(-4);
    expect(w.breastWidth).not.toBe(5);
    // unlocking the group gives back the fine lock set inside the other group, and the belly moves again
    rules = withGroupLock(rules, 'belly', false);
    expect(isLocked(rules, specs[3])).toBe(true);
    expect(isLocked(rules, specs[0])).toBe(false);
  });
  it('keeps every range inside its slider, low never above high, and reads saved rules defensively', () => {
    expect(ruleFor(withRule(NO_RULES, specs[1], { min: 40, max: -90 }), specs[1])).toEqual({ min: -15, max: 15, locked: false });
    const back = sanitizeRules({ rules: { bump: { min: 5, max: 30, locked: true }, nope: { min: 1, max: 2 } }, groups: ['breasts', 'feet'] }, specs);
    expect(back.rules).toEqual({ bump: { min: 5, max: 30, locked: true } });
    expect(back.groups).toEqual(['breasts']);
    expect(sanitizeRules('junk', specs)).toEqual(NO_RULES);
  });
  it('covers the bump and every body control in the room, each default range inside its slider', () => {
    expect(BODY_RANDOM_SPECS[0]).toMatchObject({ key: 'bump', group: 'belly', min: 0 });
    for (const s of BODY_RANDOM_SPECS) { expect(s.defaultMin).toBeGreaterThanOrEqual(s.min); expect(s.defaultMax).toBeLessThanOrEqual(s.max); expect(s.defaultMin).toBeLessThan(s.defaultMax); }
    // BUILD (2026-10-26) joins as its own group: height, lengths, widths and sizes; WALK (2026-11-08): her bob and sway
    expect(new Set(BODY_RANDOM_SPECS.map((s) => s.group))).toEqual(new Set(['belly', 'breasts', 'walk', 'build']));
  });
});

describe('character saves', () => {
  const body = (bump: number): SavedBody => ({ model: 'v2-body', bump, shape: '{"version":1,"shape":{}}', refine: false, random: withGroupLock(NO_RULES, 'belly', true) });
  const pick = (colour: number) => ({ fabric: { family: 'jersey' as const, colour }, match: true, trim: null, stitch: 1, opacity: null });
  const tee = (colour: number, length = 0): SavedClothes => ({
    outfit: 'painted tee + leggings', shirtLength: length, garments: {},
    layers: [{ choice: pick(1), detail: { mode: 'auto', material: null, nipple: 0.45, navel: 0.8 } as never, template: { id: 'leggingsFull', params: {} as never }, mask: '' },
      { choice: pick(colour), detail: { mode: 'auto', material: null, nipple: 0.45, navel: 0.8 } as never, template: { id: 'teeShort', params: { length } as never }, mask: '' }, null],
  });

  it('saves all, just the body or just the clothes under a name, keeping the part it does not replace', () => {
    let book = saveInto(EMPTY_BOOK, 'Sarah', 'all', body(90), tee(0), 't1');
    book = saveInto(book, ' sarah ', 'body', body(95), tee(9), 't2');
    expect(book.characters).toHaveLength(1);
    expect(book.characters[0].body?.bump).toBe(95);
    expect((book.characters[0].clothes as SavedClothes).layers[1]?.choice.fabric?.colour).toBe(0);
    book = saveInto(book, 'Lena', 'clothes', body(0), tee(4), 't3');
    expect(book.characters.map((c) => c.name)).toEqual(['Lena', 'Sarah']);
    expect(book.characters[0].body).toBeNull();
    expect(holds(book.characters[0])).toBe('own outfit');
    expect(removeFrom(book, 'LENA').characters.map((c) => c.name)).toEqual(['Sarah']);
  });

  it('keeps a character wearing a library outfit as a reference with only her changes, and never alters the original', () => {
    let book = saveOutfit(EMPTY_BOOK, 'Academy uniform', tee(0), 't1');
    // Sarah wears it in red (colour 15) at a longer length
    const hers = clothesFor(book, tee(15, 0.4), 'Academy uniform');
    expect('basedOn' in hers).toBe(true);
    book = saveInto(book, 'Sarah', 'clothes', body(90), hers, 't2');
    expect(holds(book.characters[0])).toBe('"Academy uniform" + her changes');
    const worn = resolveClothes(book, book.characters[0].clothes)!;
    expect(worn.layers[1]?.choice.fabric?.colour).toBe(15);
    expect(worn.shirtLength).toBe(0.4);
    // the library outfit is untouched
    expect(book.outfits[0].clothes.layers[1]?.choice.fabric?.colour).toBe(0);
    // a change to its make (another template) is kept as her own outfit instead
    const remade = { ...tee(15), layers: [tee(15).layers[0], { ...tee(15).layers[1]!, template: { id: 'teeV', params: {} as never } }, null] };
    expect('basedOn' in clothesFor(book, remade, 'Academy uniform')).toBe(false);
    // a reference to an outfit no longer in the library resolves to nothing rather than to something else
    expect(resolveClothes({ ...book, outfits: [] }, book.characters[0].clothes)).toBeNull();
  });

  it('exports and imports the whole book, characters and outfits, and refuses what is not one', () => {
    let book = saveOutfit(EMPTY_BOOK, 'Combat', tee(3), 't0');
    book = saveInto(book, 'Sarah', 'all', body(90), clothesFor(book, tee(5), 'Combat'), 't1');
    const back = importBook(exportBook(book))!;
    expect(back).toEqual(book);
    expect(importBook('{"version":2}')).toBeNull();
    expect(importBook('not json')).toBeNull();
    const merged = mergeBooks(saveInto(EMPTY_BOOK, 'Lena', 'body', body(10), tee(1), 'x'), back);
    expect(merged.characters.map((c) => c.name)).toEqual(['Sarah', 'Lena']);
    expect(merged.outfits.map((o) => o.name)).toEqual(['Combat']);
    // the body's ranges and locks come back
    expect(back.characters[0].body?.random.groups).toEqual(['belly']);
  });

  it('keeps BREAST and NAVEL DETAIL with the clothes, each AUTO or MANUAL, never with the body (Joshua, 2026-10-22)', () => {
    const manual: SavedClothes = { ...tee(0), detail: { nipple: 0.2, navel: null } };
    let book = saveInto(EMPTY_BOOK, 'Sarah', 'all', body(90), manual, 't1');
    // a body-only save leaves her clothes' detail alone
    book = saveInto(book, 'Sarah', 'body', body(120), tee(9), 't2');
    expect((book.characters[0].clothes as SavedClothes).detail).toEqual({ nipple: 0.2, navel: null });
    // and it comes back through a file, clamped, and absent stays absent (AUTO)
    const back = importBook(exportBook(saveOutfit(book, 'Plain', tee(1), 't3')))!;
    expect((back.characters[0].clothes as SavedClothes).detail).toEqual({ nipple: 0.2, navel: null });
    expect(back.outfits[0].clothes.detail).toBeUndefined();
    const odd = importBook(JSON.stringify({ version: 1, outfits: [{ name: 'x', clothes: { ...tee(0), detail: { nipple: 7, navel: 'no' } } }] }))!;
    expect(odd.outfits[0].clothes.detail).toEqual({ nipple: 1, navel: null });
    // VULVA DETAIL comes back too (a fault found 2026-11-29: it was written and dropped as it was read), and none is none
    const lips = importBook(exportBook(saveInto(EMPTY_BOOK, 'Mia', 'all', body(0), { ...tee(0), detail: { nipple: null, navel: null, vulva: 0.3 } }, 't1')))!;
    expect((lips.characters[0].clothes as SavedClothes).detail).toEqual({ nipple: null, navel: null, vulva: 0.3 });
    expect(importBook(JSON.stringify({ version: 1, outfits: [{ name: 'y', clothes: { ...tee(0), detail: { nipple: null, navel: null, vulva: 'x' } } }] }))!.outfits[0].clothes.detail).toEqual({ nipple: null, navel: null });
    // and BODY DETAIL (the trunk's muscles, bodySmoothing.ts) the same way
    const trunk = importBook(exportBook(saveInto(EMPTY_BOOK, 'John', 'all', body(0), { ...tee(0), detail: { nipple: null, navel: null, body: 0.15 } }, 't1')))!;
    expect((trunk.characters[0].clothes as SavedClothes).detail).toEqual({ nipple: null, navel: null, body: 0.15 });
    // a character's detail on a shared outfit is one of her overrides, and resolves back
    book = saveOutfit(EMPTY_BOOK, 'Casual', tee(0), 't1');
    const ref = clothesFor(book, { ...tee(0), detail: { nipple: null, navel: 0.5 } }, 'Casual');
    expect('basedOn' in ref && ref.overrides.detail).toEqual({ nipple: null, navel: 0.5 });
    book = saveInto(book, 'Lena', 'clothes', body(0), ref, 't2');
    expect(resolveClothes(book, book.characters[0].clothes)!.detail).toEqual({ nipple: null, navel: 0.5 });
    // unchanged detail adds nothing to a reference
    const same = clothesFor(book, tee(0), 'Casual');
    expect('basedOn' in same && 'detail' in same.overrides).toBe(false);
    expect(resolveClothes(book, same)!.detail).toEqual(AUTO_DETAIL);
  });

  it('keeps her sneakers with her clothes: saved, read back, an override on a shared outfit, and none said kept as none', () => {
    // (Joshua, 2026-11-07: her sneakers, sneakers.ts)
    const shod: SavedClothes = { ...tee(0), shoes: 'sneakers' };
    const back = importBook(exportBook(saveOutfit(EMPTY_BOOK, 'Lab day', shod, 't1')))!;
    expect(back.outfits[0].clothes.shoes).toBe('sneakers');
    expect(importBook(JSON.stringify({ version: 1, outfits: [{ name: 'x', clothes: { ...tee(0), shoes: 'boots' } }] }))!.outfits[0].clothes.shoes).toBeUndefined();
    // on a shared outfit without them, her sneakers are one of her overrides, and resolve back
    let book = saveOutfit(EMPTY_BOOK, 'Casual', tee(0), 't1');
    const ref = clothesFor(book, shod, 'Casual');
    expect('basedOn' in ref && ref.overrides.shoes).toBe('sneakers');
    book = saveInto(book, 'Sarah', 'clothes', body(0), ref, 't2');
    expect(resolveClothes(book, book.characters[0].clothes)!.shoes).toBe('sneakers');
    // barefoot on that outfit is no change; a save from before shoes is barefoot when compared
    const bare = clothesFor(book, { ...tee(0), shoes: 'none' }, 'Casual');
    expect('basedOn' in bare && 'shoes' in bare.overrides).toBe(false);
    expect(sameClothes(tee(0), { ...tee(0), shoes: 'none' })).toBe(true);
    expect(sameClothes(tee(0), shod)).toBe(false);
  });

  it('keeps her skirt\'s numbers with her clothes where they are not the outfit\'s own: saved, read back, and part of how an outfit is made', () => {
    // (Joshua, 2026-11-17: a skirt's length, fit and flare, moved in its panel; `skirt/skirtDraft.ts` `SkirtRecord`)
    const plain: SavedClothes = { ...tee(0), outfit: 'cloth pencil skirt (under belly)' };
    const record = { version: 1 as const, settings: { top: 'under' as const, tucked: false, length: 0.8, flare: 0.1, fit: 0.25 } };
    const mine: SavedClothes = { ...plain, skirt: record };
    const back = importBook(exportBook(saveOutfit(EMPTY_BOOK, 'Long and close', mine, 't1')))!;
    expect(back.outfits[0].clothes.skirt).toEqual(record);
    // (a save from before, and a skirt nobody moved, hold none: that outfit's own)
    expect(importBook(exportBook(saveOutfit(EMPTY_BOOK, 'As it comes', plain, 't1')))!.outfits[0].clothes.skirt).toBeUndefined();
    // what a file says is clamped, and a record of another version is left out, never misread
    const read = (skirt: unknown) => importBook(JSON.stringify({ version: 1, outfits: [{ name: 'x', clothes: { ...plain, skirt } }] }))!.outfits[0].clothes.skirt;
    expect(read({ version: 1, settings: { top: 'under', length: 9, flare: -2, fit: 2 } })).toEqual({ version: 1, settings: { top: 'under', tucked: false, length: 1, flare: 0 } });
    expect(read({ version: 2, settings: record.settings })).toBeUndefined(); expect(read('long')).toBeUndefined();
    // changed clothes: a skirt moved, and moved back
    expect(sameClothes(plain, mine)).toBe(false); expect(sameClothes(mine, { ...plain, skirt: { version: 1, settings: { ...record.settings } } })).toBe(true);
    expect(sameClothes(mine, { ...plain, skirt: { version: 1, settings: { ...record.settings, fit: 0.3 } } })).toBe(false);
    // on a shared outfit, a skirt she moved makes the outfit her own (a slider is how an outfit is made); unmoved, she wears a reference
    const book = saveOutfit(EMPTY_BOOK, 'Pencil', plain, 't1');
    expect('basedOn' in clothesFor(book, plain, 'Pencil')).toBe(true);
    const own = clothesFor(book, mine, 'Pencil');
    expect('basedOn' in own).toBe(false); expect((own as SavedClothes).skirt).toEqual(record);
    // ...and a character who wears a shared outfit whose skirt was moved wears that skirt
    const shared = saveOutfit(EMPTY_BOOK, 'Long and close', mine, 't1'), ref = clothesFor(shared, mine, 'Long and close');
    expect('basedOn' in ref).toBe(true);
    expect(resolveClothes(shared, ref)!.skirt).toEqual(record);
  });

  it('tells changed clothes from unchanged ones, and saving a copy as new never touches the original', () => {
    expect(sameClothes(tee(0), { ...tee(0), detail: AUTO_DETAIL })).toBe(true);
    expect(sameClothes(tee(0), tee(12))).toBe(false);
    expect(sameClothes(tee(0), { ...tee(0), detail: { nipple: 0.3, navel: null } })).toBe(false);
    // "Sarah Casual": the default in red jersey and charcoal athletic knit, saved as new; the default is unchanged
    const casual: SavedClothes = { ...tee(11), layers: [{ ...tee(0).layers[0]!, choice: { ...pick(2), fabric: { family: 'athletic', colour: 2 } } }, tee(11).layers[1], null] };
    const book = saveOutfit(saveOutfit(EMPTY_BOOK, 'Default copy', tee(0), 't0'), 'Sarah Casual', casual, 't1');
    expect(book.outfits.map((o) => o.name)).toEqual(['Sarah Casual', 'Default copy']);
    expect(book.outfits[1].clothes.layers[1]?.choice.fabric?.colour).toBe(0);
    expect(book.outfits[0].clothes.layers[0]?.choice.fabric).toEqual({ family: 'athletic', colour: 2 });
  });
});

describe('outfit pieces', () => {
  it('names every coverage template as a TOP, BOTTOM, ONE-PIECE or LEGWEAR', () => {
    expect(pieceKind('teeShort')).toBe('top');
    expect(pieceKind('sportsBra')).toBe('top');
    expect(pieceKind('leggingsFull')).toBe('bottom');
    expect(pieceKind('shortsBike')).toBe('bottom');
    expect(pieceKind('swimsuit')).toBe('onePiece');
    expect(pieceKind('bodysuit')).toBe('onePiece');
    expect(pieceKind('socks')).toBe('legwear');
    expect(pieceKind('nope')).toBeNull();
    for (const t of COVERAGE_TEMPLATES) expect(pieceKind(t.id)).not.toBeNull();
  });
});

describe('his navel in a save', () => {
  const him = { model: 'male-base', bump: 0, shape: '', refine: true, random: NO_RULES } as const;
  it('reads his innie from a save that keeps none, and from hers', () => {
    expect(maleNavelOf({ ...him })).toBe(0);
    expect(maleNavelOf({ ...him, model: 'v2-body', maleNavel: 1 })).toBe(0);
    expect(maleNavelOf(null)).toBe(0);
  });
  it('reads back what was kept, as the nearest of innie, half out and outie', () => {
    expect(maleNavelOf({ ...him, maleNavel: 0.5 })).toBe(0.5);
    expect(maleNavelOf({ ...him, maleNavel: 1 })).toBe(1);
    expect(maleNavelOf({ ...him, maleNavel: 0.8 })).toBe(1);
    expect(maleNavelOf({ ...him, maleNavel: Number.NaN })).toBe(0);
    expect(maleNavelOf({ ...him, maleNavel: 7 })).toBe(1);
  });
  // a fault found in the room (2026-11-30): the book kept "maleNavel": 1 and the reader dropped it -- loaded, he was an innie
  it('is kept through the book as the room reads it, and through an export', () => {
    const clothes: SavedClothes = { outfit: 'none', removed: [], fabrics: {}, paint: [] } as unknown as SavedClothes;
    const book = saveInto(EMPTY_BOOK, 'John', 'all', { ...him, maleNavel: 1 }, clothes, '2026-11-30T00:00:00Z');
    const back = importBook(exportBook(book));
    expect(maleNavelOf(back?.characters[0].body)).toBe(1);
    expect(back?.characters[0].body?.maleNavel).toBe(1);
    const half = importBook(exportBook(saveInto(EMPTY_BOOK, 'John', 'all', { ...him, maleNavel: 0.5 }, clothes, '2026-11-30T00:00:00Z')));
    expect(half?.characters[0].body?.maleNavel).toBe(0.5);
    // an innie and hers keep none
    const innie = importBook(exportBook(saveInto(EMPTY_BOOK, 'John', 'all', { ...him }, clothes, '2026-11-30T00:00:00Z')));
    expect(innie?.characters[0].body && 'maleNavel' in innie.characters[0].body).toBe(false);
    const hers = importBook(exportBook(saveInto(EMPTY_BOOK, 'Mary', 'all', { ...him, model: 'v2-body', maleNavel: 1 }, clothes, '2026-11-30T00:00:00Z')));
    expect(hers?.characters[0].body && 'maleNavel' in hers.characters[0].body).toBe(false);
  });
});
