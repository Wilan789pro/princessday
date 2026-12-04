import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { RotateCcw } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { sparklePath } from '../../avatar/parts';
import { surpriseCopy as T } from '../../content/heart';
import { personal } from '../../content/personal';
import type { GiftBodyProps } from '../registry';
import { PaperCard } from '../shared/PaperCard';
import { bool, createStore, isObj } from '../shared/store';
import '../shared/shared.css';
import './heart.css';

/** #10 whether the box is already untied (it then stays open). */
export const surpriseStore = createStore('prism:surprise:v1', (raw) => ({ opened: isObj(raw) ? bool(raw.opened) : false }), () => ({ opened: false }));

const PULL_PX = 34;

/** #10 THE SWEETEST SURPRISE – pull the ribbon, the lid lifts: a little truffle and her note (personal.sweetestSurprise). */
export default function SweetestSurprise({ reduced }: GiftBodyProps) {
  const [open, setOpen] = useState(() => surpriseStore.load().opened);
  const [justOpened, setJustOpened] = useState(false);
  const [pull, setPull] = useState(0);
  const start = useRef<number | null>(null);
  const note = useRef<HTMLDivElement>(null);
  const bow = useRef<HTMLButtonElement>(null);
  const opening = useRef(false);

  useEffect(() => {
    if (justOpened) {
      const id = setTimeout(() => note.current?.focus({ preventScroll: false }), reduced ? 50 : 1300);
      return () => clearTimeout(id);
    }
  }, [justOpened, reduced]);

  const untie = () => {
    if (open || opening.current) return;
    opening.current = true;
    setOpen(true);
    setJustOpened(true);
    setPull(0);
    surpriseStore.save({ opened: true });
    audio.init();
    [2, 4, 6].forEach((n, i) => setTimeout(() => audio.chime(n), (reduced ? 0 : 500) + i * 180));
  };

  const retie = () => {
    opening.current = false;
    setOpen(false);
    setJustOpened(false);
    surpriseStore.save({ opened: false });
    requestAnimationFrame(() => bow.current?.focus());
  };

  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    start.current = e.clientY;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e: RPointerEvent<HTMLButtonElement>) => {
    if (start.current === null) return;
    const dy = Math.max(0, e.clientY - start.current);
    setPull(Math.min(dy, PULL_PX + 10));
    if (dy > PULL_PX) {
      start.current = null;
      untie();
    }
  };
  const up = () => {
    start.current = null;
    setPull(0);
  };

  return (
    <div className="gx ss">
      <p className="gx__lead serif">{T.lead}</p>
      <div className={`gx__stage ss-stage ${open ? 'is-open' : ''} ${justOpened && !reduced ? 'is-opening' : ''} ${reduced ? 'is-still' : ''}`}>
        <svg viewBox="0 0 300 280" role="img" aria-label={T.boxLabel(open)}>
          <defs>
            <linearGradient id="ss-box" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffd6e0" />
              <stop offset="1" stopColor="#f4a6c0" />
            </linearGradient>
            <pattern id="ss-stripe" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(0)">
              <rect width="8" height="16" fill="#fff" opacity="0.35" />
            </pattern>
            <radialGradient id="ss-glow" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#fff3c4" stopOpacity="0.9" />
              <stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="150" cy="250" rx="110" ry="14" fill="#000" opacity="0.25" />
          {/* inside the box */}
          <g className="ss-inside">
            <ellipse cx="150" cy="118" rx="90" ry="60" fill="url(#ss-glow)" />
            <path d="M74 132 L226 132 L214 150 L86 150 Z" fill="#fff8ee" />
            <path d="M84 136 Q110 120 130 138 Q150 118 170 138 Q190 120 216 136" fill="#fbe9dc" stroke="#e7c8d2" strokeWidth="1.5" />
            <g transform="translate(130 118)">
              <circle r="16" fill="#5a3420" />
              <path d="M-12 -6 Q0 -14 12 -6" stroke="#8a5a3c" strokeWidth="2.4" fill="none" />
              <circle cx="-5" cy="-7" r="2.4" fill="#fff" opacity="0.45" />
              <path d={sparklePath(4, -10, 4)} fill="#f2c66d" />
            </g>
            <g transform="translate(178 104) rotate(8)">
              <rect x="-16" y="-20" width="34" height="42" rx="2" fill="#fdf6e6" stroke="#b8892f" strokeWidth="1.2" />
              <path d="M-10 -8 h22 M-10 0 h18 M-10 8 h20" stroke="#b8892f" strokeOpacity="0.5" strokeWidth="1.2" />
              <path d="M-4 -14 a3 3 0 0 1 6 0 a3 3 0 0 1 6 0 q0 4 -6 8 q-6 -4 -6 -8" fill="#d84a78" />
            </g>
          </g>
          {/* box body */}
          <rect x="70" y="132" width="160" height="112" rx="6" fill="url(#ss-box)" stroke="#d06a8b" strokeWidth="2" />
          <rect x="70" y="132" width="160" height="112" rx="6" fill="url(#ss-stripe)" />
          {/* ribbon on the body */}
          <g className="ss-ribbon">
            <rect x="140" y="132" width="20" height="112" fill="#a8274f" />
          </g>
          {/* lid */}
          <g className="ss-lid">
            <rect x="62" y="110" width="176" height="30" rx="6" fill="url(#ss-box)" stroke="#d06a8b" strokeWidth="2" />
            <g className="ss-ribbon">
              <rect x="140" y="110" width="20" height="30" fill="#a8274f" />
              <rect x="62" y="119" width="176" height="11" fill="#a8274f" />
            </g>
          </g>
        </svg>
        {!open && (
          <button
            ref={bow}
            type="button"
            className="ss-bow"
            aria-label={T.pull}
            onClick={untie}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            style={{ ['--pull' as string]: `${pull}px` }}
          >
            <svg viewBox="-60 -40 120 110" aria-hidden="true" focusable="false">
              <path d="M0 0 C-30 -34 -58 -20 -46 0 C-38 14 -14 8 0 0 Z" fill="#c23a66" stroke="#7a1636" strokeWidth="2" />
              <path d="M0 0 C30 -34 58 -20 46 0 C38 14 14 8 0 0 Z" fill="#c23a66" stroke="#7a1636" strokeWidth="2" />
              <g className="ss-tails">
                <path d="M-4 4 L-20 46 L-12 42 L-8 52 Z" fill="#a8274f" stroke="#7a1636" strokeWidth="1.6" strokeLinejoin="round" />
                <path d="M4 4 L18 50 L10 46 L8 56 Z" fill="#a8274f" stroke="#7a1636" strokeWidth="1.6" strokeLinejoin="round" />
              </g>
              <ellipse rx="9" ry="7" fill="#d84a78" stroke="#7a1636" strokeWidth="2" />
            </svg>
          </button>
        )}
      </div>

      {!open && <p className="gx__note">{T.pullHint}</p>}

      {open && (
        <div ref={note} tabIndex={-1} className="ss-note" aria-live="polite">
          <PaperCard>
            {personal.sweetestSurprise.message.split(/\n{2,}/).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </PaperCard>
        </div>
      )}
      {open && (
        <div className="gx__actions">
          <button type="button" className="btn btn--ghost btn--small" onClick={retie}>
            <RotateCcw size={16} aria-hidden="true" /> {T.tieAgain}
          </button>
        </div>
      )}
    </div>
  );
}
