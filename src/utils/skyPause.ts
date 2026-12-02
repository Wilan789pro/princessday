/**
 * Lets an overlay pause the Starfield's animation loop (e.g. while a gift is
 * open) without coupling components. The Starfield listens for this event.
 */
export const SKY_PAUSE_EVENT = 'starfield-pause';

export function pauseSky(paused: boolean): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<boolean>(SKY_PAUSE_EVENT, { detail: paused }));
}
