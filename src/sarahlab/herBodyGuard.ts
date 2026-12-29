/**
 * WHICH BODY HER MODEL OPENS ON, AND A GUARD FOR OUR OWN SKIN (Joshua, 2026-12-28: WEAR NEW SKIN "restarted the app and
 * crashed" on his iPhone; "when you say Wear New Skin, it on purpose resets and drops the old skin, loading the new skin if
 * saved, otherwise, will download/update first").
 *
 * WEAR NEW SKIN keeps 'own' on the device and loads the room again with our skin AS HER BODY (her Meshy body not loaded at
 * all). A phone short of memory closes the page while it opens, and a choice kept on the device would then be tried again
 * at every open -- his Home Screen app crashing each time. So while our skin opens a mark is kept beside the choice; it is
 * cleared once she has been shown and has stood `OWN_OPEN_SETTLE_MS`. Opened with the mark still there, the last open did
 * not finish: the room opens on her Meshy body, the choice is dropped, and the room says why (`fellBack`).
 *
 * The address (`?herbody=own` / `?herbody=meshy`) wins over the device and is never guarded; a probe or a bake opens on her
 * Meshy body unless its address says otherwise.
 */

export const HER_BODY_KEY = 'character-builder-her-body';
/** set while our skin opens; cleared once she has stood a while (`OWN_OPEN_SETTLE_MS`) */
export const HER_BODY_OPENING_KEY = 'character-builder-her-body-opening';
/**
 * How long after she is shown our skin is counted as opened (GAME TUNING): on his phone the game skin over her crashed
 * 10 to 15 s after it was put on (Joshua, 2026-12-23), so well past that.
 */
export const OWN_OPEN_SETTLE_MS = 30_000;

export interface KeyStore { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }

export interface HerBodyOpen {
  /** the body her model loads: 'own' our skin, null her Meshy skin */
  readonly herBody: 'own' | null;
  /** whether this open is guarded (our skin, chosen on the device): the room clears the mark once she has stood a while */
  readonly guarded: boolean;
  /** whether the last open of our skin did not finish, so this one fell back to her Meshy body */
  readonly fellBack: boolean;
}

/**
 * Decide the body for this open, and keep the guard's marks. `asked` is the address's `herbody` (or null); `measuring` a
 * probe or a bake. A store that throws (a private window) is a store that keeps nothing: her Meshy body.
 */
export function openHerBody(store: KeyStore | null, asked: string | null, measuring: boolean): HerBodyOpen {
  if (asked === 'own') return { herBody: 'own', guarded: false, fellBack: false };
  if (asked === 'meshy' || measuring || !store) return { herBody: null, guarded: false, fellBack: false };
  try {
    if (store.getItem(HER_BODY_KEY) !== 'own') { store.removeItem(HER_BODY_OPENING_KEY); return { herBody: null, guarded: false, fellBack: false }; }
    if (store.getItem(HER_BODY_OPENING_KEY)) {
      // the last open of our skin never stood: her Meshy body, and the choice dropped
      store.removeItem(HER_BODY_KEY); store.removeItem(HER_BODY_OPENING_KEY);
      return { herBody: null, guarded: false, fellBack: true };
    }
    store.setItem(HER_BODY_OPENING_KEY, String(Date.now()));
    return { herBody: 'own', guarded: true, fellBack: false };
  } catch {
    return { herBody: null, guarded: false, fellBack: false };
  }
}

/** She has been shown and stood a while: our skin opened on this device. */
export function herBodyOpened(store: KeyStore | null): void {
  try { store?.removeItem(HER_BODY_OPENING_KEY); } catch { /* a private window */ }
}

/** The choice changed by hand (WEAR NEW SKIN, or BACK TO MESHY SKIN): kept, and the guard's marks cleared. */
export function chooseHerBody(store: KeyStore | null, next: 'own' | null): void {
  try {
    if (!store) return;
    if (next) store.setItem(HER_BODY_KEY, next); else store.removeItem(HER_BODY_KEY);
    store.removeItem(HER_BODY_OPENING_KEY);
  } catch { /* a private window */ }
}
