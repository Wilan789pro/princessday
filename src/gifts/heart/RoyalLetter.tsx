import { useEffect, useRef, useState } from 'react';
import { audio } from '../../audio/AudioEngine';
import { letterCopy as T } from '../../content/heart';
import { personal } from '../../content/personal';
import type { GiftBodyProps } from '../registry';
import { PaperCard } from '../shared/PaperCard';
import { letterStore } from './stores';
import { NameText } from '../../components/RoyalName/NameText';
import '../shared/shared.css';
import './heart.css';

const BREAK_MS = 950;

/** #3 THE ROYAL LETTER (Star I) – a cream envelope, a sapphire wax seal, and her words (never committed: content/personal.ts). */
export default function RoyalLetter({ reduced, onMoment }: GiftBodyProps) {
  const [open, setOpen] = useState(() => letterStore.load().opened);
  const [breaking, setBreaking] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const timer = useRef<number>();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Its moment: the letter is open and read to the end (a short letter counts at once).
  useEffect(() => {
    if (!open) return;
    const paper = wrap.current?.querySelector<HTMLElement>('.paper');
    if (!paper) return;
    const check = () => {
      if (paper.scrollTop + paper.clientHeight >= paper.scrollHeight - 12) {
        onMoment?.();
        paper.removeEventListener('scroll', check);
      }
    };
    const raf = requestAnimationFrame(check);
    paper.addEventListener('scroll', check, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      paper.removeEventListener('scroll', check);
    };
  }, [open, onMoment]);

  // Move focus with the change (not on first render): to the letter when it opens, to the seal when folded.
  useEffect(() => {
    if (!moved.current) return;
    const target = wrap.current?.querySelector<HTMLElement>(open ? '.paper' : '.rl-seal');
    target?.focus({ preventScroll: false });
  }, [open]);

  const breakSeal = () => {
    if (breaking) return;
    audio.init();
    audio.clunk();
    window.setTimeout(() => audio.chime(4), 180);
    letterStore.save({ opened: true });
    moved.current = true;
    if (reduced) {
      setOpen(true);
      return;
    }
    setBreaking(true);
    timer.current = window.setTimeout(() => {
      setBreaking(false);
      setOpen(true);
    }, BREAK_MS);
  };

  const fold = () => {
    letterStore.save({ opened: false });
    moved.current = true;
    setOpen(false);
  };

  const { title, paragraphs, signature } = personal.royalLetter;

  return (
    <div className="gx rl" ref={wrap}>
      <p className="gx__lead serif">{T.lead}</p>

      {open ? (
        <>
          <div className={`rl-letter${reduced ? '' : ' rl-letter--rise'}`}>
            <PaperCard title={<NameText text={title} nameOnOwnLine />} signature={signature ? <NameText text={signature} /> : undefined} labelledBy="rl-title">
              {paragraphs.map((p, i) => (
                <p key={i}>
                  <NameText text={p} />
                </p>
              ))}
            </PaperCard>
          </div>
          <div className="gx__actions">
            <button type="button" className="btn btn--ghost" onClick={fold}>
              {T.fold}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className={`rl-env${breaking ? ' is-breaking' : ''}`}>
            <EnvelopeArt />
            <button type="button" className="rl-seal" onClick={breakSeal} aria-label={T.sealLabel} aria-describedby="rl-hint" disabled={breaking}>
              <SealArt />
            </button>
          </div>
          <p className="gx__note" id="rl-hint">
            {T.sealHint}
          </p>
        </>
      )}
    </div>
  );
}

function EnvelopeArt() {
  return (
    <svg className="rl-env__art" viewBox="0 0 300 200" role="img" aria-label={T.envelopeLabel}>
      <defs>
        <linearGradient id="rl-paper" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbf3e2" />
          <stop offset="1" stopColor="#efdcb9" />
        </linearGradient>
        <linearGradient id="rl-flap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6e8cc" />
          <stop offset="1" stopColor="#e8d0a4" />
        </linearGradient>
      </defs>
      {/* the flap, opened (behind the letter) */}
      <path className="rl-env__flap-open" d="M8 40 L150 -34 L292 40 Z" fill="url(#rl-flap)" stroke="#d2b27a" strokeWidth="1.2" />
      {/* the letter, rising when the seal breaks */}
      <g className="rl-env__sheet">
        <rect x="34" y="46" width="232" height="140" rx="3" fill="#fffaf0" stroke="#e3cfa6" />
        {[66, 82, 98, 114].map((y) => (
          <line key={y} x1="56" x2={y === 114 ? 180 : 244} y1={y} y2={y} stroke="#d9c59f" strokeWidth="2" strokeLinecap="round" />
        ))}
      </g>
      {/* envelope body */}
      <rect x="8" y="40" width="284" height="152" rx="6" fill="url(#rl-paper)" stroke="#d2b27a" strokeWidth="1.2" />
      <path d="M8 192 L150 104 L292 192" fill="none" stroke="#dcc293" strokeWidth="1.2" />
      <path d="M8 40 L118 124 M292 40 L182 124" fill="none" stroke="#e2cba1" strokeWidth="1" />
      {/* the flap, closed */}
      <path className="rl-env__flap" d="M8 40 L150 128 L292 40 Z" fill="url(#rl-flap)" stroke="#d2b27a" strokeWidth="1.2" />
      {/* a fine gold rule */}
      <rect x="16" y="48" width="268" height="136" rx="3" fill="none" stroke="#c9a24e" strokeOpacity="0.45" strokeDasharray="2 4" />
    </svg>
  );
}

/** An irregular wax blob, sapphire, embossed with a little crown. Two halves, so it can crack. */
const WAX = (() => {
  const pts = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    const r = 45 + [2, -1.5, 1, -2.5, 1.8, -1, 2.4, -1.8, 0.6][i % 9];
    return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r];
  });
  return `M${pts.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join(' L')} Z`;
})();
const CRACK = '50,-4 46,20 55,38 46,56 55,73 48,104';

function SealArt() {
  const halves = [
    { id: 'rl-l', poly: `-4,-4 ${CRACK} -4,104` },
    { id: 'rl-r', poly: `104,-4 ${CRACK} 104,104` },
  ];
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="rl-wax" cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#6f9cf0" />
          <stop offset="0.45" stopColor="#2c5cc9" />
          <stop offset="1" stopColor="#14306f" />
        </radialGradient>
        {halves.map((h) => (
          <clipPath key={h.id} id={h.id}>
            <polygon points={h.poly} />
          </clipPath>
        ))}
      </defs>
      {halves.map((h, i) => (
        <g key={h.id} className={`rl-half rl-half--${i ? 'r' : 'l'}`} clipPath={`url(#${h.id})`}>
          <path d={WAX} fill="url(#rl-wax)" />
          <circle cx="50" cy="50" r="31" fill="none" stroke="#123068" strokeWidth="2.4" opacity="0.7" />
          <circle cx="50" cy="50" r="31" fill="none" stroke="#9cc0ff" strokeWidth="1" opacity="0.5" transform="translate(-0.8 -0.8)" />
          {/* embossed crown */}
          <path d="M33 60 L30 40 L40 49 L50 34 L60 49 L70 40 L67 60 Z" fill="#1b3f8f" stroke="#a9c7ff" strokeOpacity="0.55" strokeWidth="1.1" strokeLinejoin="round" />
          <rect x="33" y="61" width="34" height="5" rx="1.5" fill="#1b3f8f" stroke="#a9c7ff" strokeOpacity="0.55" strokeWidth="1" />
          <ellipse cx="36" cy="30" rx="9" ry="5" fill="#ffffff" opacity="0.28" transform="rotate(-30 36 30)" />
        </g>
      ))}
    </svg>
  );
}
