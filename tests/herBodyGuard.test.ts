import { describe, expect, it } from 'vitest';
import { chooseHerBody, herBodyOpened, HER_BODY_KEY, HER_BODY_OPENING_KEY, openHerBody, type KeyStore } from '../src/sarahlab/herBodyGuard';

/** A device's store, as localStorage keeps it. */
function store(start: Record<string, string> = {}): KeyStore & { all: Record<string, string> } {
  const all: Record<string, string> = { ...start };
  return { all, getItem: (k) => (k in all ? all[k] : null), setItem: (k, v) => { all[k] = v; }, removeItem: (k) => { delete all[k]; } };
}

describe('which body her model opens on, and the guard for our skin', () => {
  it('opens on Meshy when nothing is kept', () => {
    expect(openHerBody(store(), null, false)).toEqual({ herBody: null, guarded: false, fellBack: false });
  });

  it('opens on our skin when WEAR kept it, and marks the open until she has stood', () => {
    const s = store();
    chooseHerBody(s, 'own');
    const o = openHerBody(s, null, false);
    expect(o).toEqual({ herBody: 'own', guarded: true, fellBack: false });
    expect(s.all[HER_BODY_OPENING_KEY]).toBeDefined();
    herBodyOpened(s);
    expect(s.all[HER_BODY_OPENING_KEY]).toBeUndefined();
    // stood: the next open is our skin again
    expect(openHerBody(s, null, false).herBody).toBe('own');
  });

  it('an open of our skin that never stood falls back to Meshy, drops the choice, and says so once', () => {
    const s = store();
    chooseHerBody(s, 'own');
    openHerBody(s, null, false); // ... and the phone closed the page before she stood
    const o = openHerBody(s, null, false);
    expect(o).toEqual({ herBody: null, guarded: false, fellBack: true });
    expect(s.all[HER_BODY_KEY]).toBeUndefined();
    expect(s.all[HER_BODY_OPENING_KEY]).toBeUndefined();
    // and the one after is plain Meshy, no crash loop
    expect(openHerBody(s, null, false)).toEqual({ herBody: null, guarded: false, fellBack: false });
  });

  it('WEAR pressed again after a fall-back tries our skin afresh', () => {
    const s = store({ [HER_BODY_OPENING_KEY]: '1' });
    chooseHerBody(s, 'own');
    expect(openHerBody(s, null, false).herBody).toBe('own');
  });

  it('BACK TO MESHY clears the choice and the mark', () => {
    const s = store({ [HER_BODY_KEY]: 'own', [HER_BODY_OPENING_KEY]: '1' });
    chooseHerBody(s, null);
    expect(s.all).toEqual({});
  });

  it('the address wins and is never guarded; a probe opens on Meshy unless its address says', () => {
    const s = store({ [HER_BODY_KEY]: 'own' });
    expect(openHerBody(s, 'own', false)).toEqual({ herBody: 'own', guarded: false, fellBack: false });
    expect(openHerBody(s, 'meshy', false).herBody).toBeNull();
    expect(openHerBody(s, null, true).herBody).toBeNull();
    expect(openHerBody(s, 'own', true).herBody).toBe('own');
    expect(s.all[HER_BODY_OPENING_KEY]).toBeUndefined();
  });

  it('a store that keeps nothing (or throws) opens on Meshy', () => {
    expect(openHerBody(null, null, false).herBody).toBeNull();
    const throws: KeyStore = { getItem: () => { throw new Error('private'); }, setItem: () => { throw new Error('private'); }, removeItem: () => { throw new Error('private'); } };
    expect(openHerBody(throws, null, false).herBody).toBeNull();
    expect(() => { chooseHerBody(throws, 'own'); herBodyOpened(throws); }).not.toThrow();
  });
});
