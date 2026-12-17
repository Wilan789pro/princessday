import { useLayoutEffect, useRef } from 'react';

/** The smallest the name may shrink to, as a share of its normal size. */
export const MIN_FIT = 0.45;

/** The scale (≤ 1) that lets something `natural` px wide fit in `avail` px. */
export function fitScale(natural: number, avail: number): number {
  if (!(natural > 0) || !(avail > 0) || natural <= avail) return 1;
  return Math.max(MIN_FIT, Math.floor((avail / natural) * 1000) / 1000);
}

/**
 * Keeps one unbreakable line (white-space: nowrap) inside its line: when it is wider
 * than its nearest block ancestor's content box, its font scales down to fit instead
 * of wrapping or overflowing. Re-fits whenever that box or the line itself changes size
 * (rotation, fonts arriving).
 */
export function useFitLine<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    let p = el?.parentElement;
    while (p && getComputedStyle(p).display === 'inline') p = p.parentElement;
    if (!el || !p || typeof ResizeObserver === 'undefined') return;
    const box = p;
    const fit = () => {
      el.style.fontSize = '';
      const cs = getComputedStyle(box);
      const s = fitScale(el.scrollWidth, box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 1);
      if (s < 1) el.style.fontSize = s + 'em';
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return ref;
}
