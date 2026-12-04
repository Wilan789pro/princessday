import { useEffect, useRef, type ReactNode } from 'react';
import './shared.css';

export interface SceneLayer {
  /** 0 = far (barely moves) … 1 = near (moves most). */
  depth: number;
  node: ReactNode;
}

/**
 * An illustrated scene in layers with gentle parallax that follows the finger
 * or pointer. Reduced motion → a still picture.
 */
export function SceneFrame({ layers, label, reduced, className = '', children, ratio = '4 / 5' }: { layers: SceneLayer[]; label: string; reduced: boolean; className?: string; children?: ReactNode; ratio?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty('--px', x.toFixed(3));
        el.style.setProperty('--py', y.toFixed(3));
      });
    };
    const reset = () => {
      el.style.setProperty('--px', '0');
      el.style.setProperty('--py', '0');
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', reset);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', reset);
    };
  }, [reduced]);
  return (
    <div ref={ref} className={`sframe ${reduced ? 'sframe--still' : ''} ${className}`} role="img" aria-label={label} style={{ aspectRatio: ratio }}>
      {layers.map((l, i) => (
        <div key={i} className="sframe__layer" style={{ ['--depth' as string]: l.depth }} aria-hidden="true">
          {l.node}
        </div>
      ))}
      {children}
    </div>
  );
}
