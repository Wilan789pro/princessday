import { bool, createStore, isObj, oneOf, str } from '../shared/store';

/** The Royal Birthday Cake: her birthday wish – on this device only. */
export const cakeStore = createStore('prism:cake:v1', (raw) => ({ wish: isObj(raw) ? str(raw.wish, 120) : '' }), () => ({ wish: '' }));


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

/** The Atelier's portrait panel: the portrait's frame, backdrop and nameplate (her look itself comes from the Atelier). */
export const portraitStore = createStore<PortraitSettings>(
  'prism:portrait:v1',
  (raw) =>
    isObj(raw)
      ? { frame: oneOf(FRAMES, raw.frame, PORTRAIT_DEFAULT.frame), backdrop: oneOf(BACKDROPS, raw.backdrop, PORTRAIT_DEFAULT.backdrop), nameplate: bool(raw.nameplate, true) }
      : { ...PORTRAIT_DEFAULT },
  () => ({ ...PORTRAIT_DEFAULT }),
);

