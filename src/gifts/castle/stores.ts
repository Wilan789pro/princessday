import { createStore, isObj, oneOf, bool, str } from '../shared/store';

/** #1 her birthday wish – on this device only. */
export const cakeStore = createStore('prism:cake:v1', (raw) => ({ wish: isObj(raw) ? str(raw.wish, 120) : '' }), () => ({ wish: '' }));

/** #2 whether the letter's seal is already broken (it then opens unfolded). */
export const letterStore = createStore('prism:letter:v1', (raw) => ({ opened: isObj(raw) ? bool(raw.opened) : false }), () => ({ opened: false }));

export const FRAMES = ['gilded', 'floral', 'starlit', 'minimal'] as const;
export const BACKDROPS = ['velvet', 'garden', 'night', 'ivory'] as const;
export type FrameId = (typeof FRAMES)[number];
export type BackdropId = (typeof BACKDROPS)[number];
export interface PortraitSettings {
  frame: FrameId;
  backdrop: BackdropId;
  nameplate: boolean;
}
const PORTRAIT_DEFAULT: PortraitSettings = { frame: 'gilded', backdrop: 'velvet', nameplate: true };

/** #4 the portrait's frame, backdrop and nameplate (her look itself comes from the Atelier). */
export const portraitStore = createStore<PortraitSettings>(
  'prism:portrait:v1',
  (raw) =>
    isObj(raw)
      ? { frame: oneOf(FRAMES, raw.frame, PORTRAIT_DEFAULT.frame), backdrop: oneOf(BACKDROPS, raw.backdrop, PORTRAIT_DEFAULT.backdrop), nameplate: bool(raw.nameplate, true) }
      : { ...PORTRAIT_DEFAULT },
  () => ({ ...PORTRAIT_DEFAULT }),
);

/** #5 the page she was reading. */
export const legendStore = createStore('prism:legend:v1', (raw) => ({ page: isObj(raw) && typeof raw.page === 'number' && Number.isInteger(raw.page) && raw.page >= 0 && raw.page < 12 ? raw.page : 0 }), () => ({ page: 0 }));
