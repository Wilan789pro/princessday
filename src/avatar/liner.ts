import type { LinerId } from './config';

/**
 * Eyeliner styles along her upper lash line (left eye; the right eye mirrors
 * it). 'flick' is exactly her signature line from Task 02.
 */
export const LINER: Record<LinerId, { name: string; width: number; opacity?: number; tail?: string; tailWidth?: number; wing?: string; blinkTail?: string }> = {
  none: { name: 'No liner', width: 1.3, opacity: 0.75 },
  thin: { name: 'Thin', width: 1.7, tail: '70.4 102.2', tailWidth: 1.3, blinkTail: '70.5 103.4' },
  flick: { name: 'Flick', width: 2.6, tail: '68 100.4', tailWidth: 2, blinkTail: '68.5 102' },
  winged: { name: 'Winged', width: 2.9, wing: 'M74.5 104.6 L63.2 97.6 L73 101.6 Z', blinkTail: '64 99' },
};

/** "x y" on her left → the matching point on her right (mirrored around x = 100). */
export function mirrorPoint(p: string): string {
  const [x, y] = p.split(' ').map(Number);
  return `${200 - x} ${y}`;
}
