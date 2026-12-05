import { bool, createStore, isObj } from '../shared/store';

/** The Royal Love Letter: whether its seal is already broken (it then opens unfolded). */
export const letterStore = createStore('prism:letter:v1', (raw) => ({ opened: isObj(raw) ? bool(raw.opened) : false }), () => ({ opened: false }));

/** The Star Jar: how many stars she has unfolded, in order (0–25). */
export const jarStore = createStore(
  'prism:jar:v1',
  (raw) => ({ opened: isObj(raw) && typeof raw.opened === 'number' && Number.isFinite(raw.opened) ? Math.max(0, Math.min(25, Math.floor(raw.opened))) : 0 }),
  () => ({ opened: 0 }),
);

/** The Open When letters: which envelopes she has opened (by label key). */
export const openWhenStore = createStore(
  'prism:openwhen:v1',
  (raw) => ({ opened: isObj(raw) && Array.isArray(raw.opened) ? [...new Set(raw.opened.filter((x): x is string => typeof x === 'string').map((x) => x.slice(0, 80)))].slice(0, 20) : [] }),
  () => ({ opened: [] as string[] }),
);
