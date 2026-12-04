import { bool, createStore, isObj } from '../shared/store';

/** The Royal Love Letter: whether its seal is already broken (it then opens unfolded). */
export const letterStore = createStore('prism:letter:v1', (raw) => ({ opened: isObj(raw) ? bool(raw.opened) : false }), () => ({ opened: false }));
