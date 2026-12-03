import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactElement } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { LEGEND, legendCopy as T, type Vignette } from '../../content/legend';
import { REALMS } from '../../content/gifts';
import { sparklePath } from '../../avatar/parts';
import type { GiftBodyProps } from '../registry';
import { PaperCard } from '../shared/PaperCard';
import { legendStore } from './stores';
import '../shared/shared.css';
import './castle.css';

const LAST = LEGEND.length - 1;

/** #5 THE LEGEND BEGINS – an original four-page storybook; the page she was on is remembered. */
export default function LegendBegins({ reduced }: GiftBodyProps) {
  const [page, setPage] = useState(() => Math.min(legendStore.load().page, LAST));
  const [dir, setDir] = useState<'fwd' | 'back'>('fwd');
  const [turns, setTurns] = useState(0);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const book = useRef<HTMLDivElement>(null);

  // After a turn, start reading from the top of the new page.
  useEffect(() => {
    if (turns === 0) return;
    const el = book.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  }, [turns, reduced]);

  const go = (to: number) => {
    if (to < 0 || to > LAST || to === page) return;
    setDir(to > page ? 'fwd' : 'back');
    setPage(to);
    setTurns((n) => n + 1);
    legendStore.save({ page: to });
    audio.init();
    audio.tick(0);
  };
  const next = () => (page === LAST ? go(0) : go(page + 1));
  const prev = () => go(page - 1);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') go(page + 1);
    else if (e.key === 'ArrowLeft') go(page - 1);
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y) * 1.5) go(page + (dx < 0 ? 1 : -1));
  };

  const p = LEGEND[page];
  const anim = reduced || turns === 0 ? '' : ` lg-page--${dir}`;

  return (
    <div className="gx lg" onKeyDown={onKey}>
      <p className="gx__lead serif">{T.lead}</p>

      <div className="lg-book" ref={book} onPointerDown={down} onPointerUp={up} onPointerCancel={() => (swipe.current = null)}>
        <div key={`${page}-${turns}`} className={`lg-page${anim}`}>
          <PaperCard title={p.title} labelledBy={`lg-title-${page}`} className="lg-paper">
            <div className="lg-vignette">
              <VignetteArt id={p.vignette} />
            </div>
            {p.paragraphs.map((t, i) => (
              <p key={i}>{t}</p>
            ))}
          </PaperCard>
        </div>
      </div>

      <div className="lg-nav">
        <button type="button" className="btn btn--ghost btn--small lg-nav__btn" onClick={prev} aria-disabled={page === 0} aria-label={T.prev}>
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <p className="lg-nav__count mono" aria-live="polite">
          {T.pageOf(page + 1, LEGEND.length)}
        </p>
        <button type="button" className="btn btn--gold btn--small lg-nav__btn lg-nav__btn--next" onClick={next}>
          {page === LAST ? (
            <>
              <RotateCcw size={16} aria-hidden="true" /> {T.again}
            </>
          ) : (
            <>
              {T.next} <ChevronRight size={18} aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ vignettes (240 × 110) */

const ARC = Array.from({ length: 24 }, (_, i) => {
  const t = i / 23;
  return { x: 18 + t * 204, y: 54 - Math.sin(t * Math.PI) * 34 + ((i * 7) % 5) - 2, r: 1.1 + ((i * 5) % 3) * 0.45 };
});

function Rooftops({ fill }: { fill: string }) {
  return <path d="M0 110 V92 L14 92 L14 80 L22 72 L30 80 L30 92 L52 92 L60 84 L68 92 L96 92 L96 74 L104 64 L112 74 L112 92 L128 92 L128 86 L140 76 L152 86 L152 92 L176 92 L184 82 L192 92 L208 92 L208 78 L216 70 L224 78 L224 92 L240 92 V110 Z" fill={fill} />;
}

function Sky({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1e3f" />
          <stop offset="1" stopColor="#2a4680" />
        </linearGradient>
      </defs>
      <rect width="240" height="110" rx="8" fill={`url(#${id})`} />
    </>
  );
}

function VignetteArt({ id }: { id: Vignette }): ReactElement {
  const frame = <rect x="0.5" y="0.5" width="239" height="109" rx="8" fill="none" stroke="#c9a24e" strokeOpacity="0.6" />;
  let art: ReactElement;
  switch (id) {
    case 'sky':
      art = (
        <>
          <Sky id="lg-sky1" />
          {ARC.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#e9f2fc" className="lg-twinkle" style={{ animationDelay: `${(i % 6) * 0.4}s` }} />
          ))}
          <Rooftops fill="#081428" />
          {[22, 104, 216].map((x) => (
            <rect key={x} x={x - 2} y="84" width="4" height="5" fill="#f2c66d" opacity="0.7" />
          ))}
        </>
      );
      break;
    case 'star':
      art = (
        <>
          <defs>
            <linearGradient id="lg-prism" x1="0" y1="0" x2="1" y2="1">
              {['#ff8fb1', '#ffd36e', '#8ef0c4', '#7cc8ff', '#c79bff'].map((c, i) => (
                <stop key={c} offset={i / 4} stopColor={c} />
              ))}
            </linearGradient>
            <radialGradient id="lg-glow" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#fff6d8" stopOpacity="0.8" />
              <stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
            </radialGradient>
          </defs>
          <Sky id="lg-sky2" />
          {ARC.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y + 6} r={s.r * 0.8} fill="#e9f2fc" opacity="0.55" />
          ))}
          <circle cx="120" cy="42" r="34" fill="url(#lg-glow)" />
          <path className="lg-newstar" d={sparklePath(120, 42, 20)} fill="url(#lg-prism)" stroke="#fff" strokeWidth="0.8" />
          <Rooftops fill="#081428" />
          {/* two small owls on a roof */}
          {[100, 112].map((x) => (
            <g key={x} fill="#1c2a44">
              <ellipse cx={x} cy="60" rx="4.5" ry="5.5" />
              <path d={`M${x - 4} 56 l1.5 -3 l1.5 2.5 M${x + 4} 56 l-1.5 -3 l-1.5 2.5`} stroke="#1c2a44" strokeWidth="1.6" />
              <circle cx={x - 1.6} cy="58" r="1" fill="#f2c66d" />
              <circle cx={x + 1.6} cy="58" r="1" fill="#f2c66d" />
            </g>
          ))}
          <path d="M96 66 H116" stroke="#081428" strokeWidth="2" />
        </>
      );
      break;
    case 'realms': {
      const c = REALMS.map((r) => r.colour);
      art = (
        <>
          <rect width="240" height="110" rx="8" fill="#fbf3e2" />
          {/* castle */}
          <g transform="translate(18 30)">
            <path d="M0 50 V14 h6 v-6 h5 v6 h6 v-6 h5 v6 h6 v36 Z" fill={c[0]} stroke="#8a6420" strokeWidth="1.2" />
            <path d="M11 50 v-12 a3 3 0 0 1 6 0 v12" fill="#8a6420" />
          </g>
          {/* cupcake */}
          <g transform="translate(62 34)">
            <path d="M2 22 L6 46 H26 L30 22 Z" fill="#fbd9e4" stroke="#c27b95" strokeWidth="1.2" />
            <path d="M0 22 Q0 8 16 6 Q32 8 32 22 Z" fill={c[1]} stroke="#c27b95" strokeWidth="1.2" />
            <circle cx="16" cy="4" r="3.5" fill="#e0475f" />
          </g>
          {/* compass */}
          <g transform="translate(122 56)">
            <circle r="18" fill="#fff" stroke={c[2]} strokeWidth="3" />
            <path d="M0 -13 L4 0 L0 13 L-4 0 Z" fill={c[2]} />
            <path d="M0 -13 L4 0 L-4 0 Z" fill="#e0475f" />
          </g>
          {/* dragon egg */}
          <g transform="translate(166 56)">
            <ellipse cy="2" rx="14" ry="19" fill={c[3]} stroke="#b0532a" strokeWidth="1.2" />
            <path d="M-8 -6 q4 3 8 0 q4 -3 8 0" fill="none" stroke="#fff3c4" strokeWidth="1.6" />
            <circle cx="-5" cy="8" r="2.5" fill={c[3] === '#ff8f57' ? '#8a5cc9' : '#fff'} />
            <circle cx="6" cy="12" r="1.8" fill="#8a5cc9" />
          </g>
          {/* music note */}
          <g transform="translate(200 30)" fill="#3c5a8a">
            <path d="M8 4 L22 0 V30" stroke="#3c5a8a" strokeWidth="2.4" fill="none" />
            <path d="M8 4 V36" stroke="#3c5a8a" strokeWidth="2.4" />
            <ellipse cx="4" cy="37" rx="5" ry="4" />
            <ellipse cx="18" cy="31" rx="5" ry="4" />
            <circle cx="-4" cy="2" r="3" fill={c[4]} stroke="#3c5a8a" strokeWidth="0.8" />
          </g>
          {[54, 100, 144, 188].map((x) => (
            <path key={x} d={sparklePath(x, 22, 3)} fill="#c9a24e" />
          ))}
        </>
      );
      break;
    }
    default:
      art = (
        <>
          <Sky id="lg-sky4" />
          {/* the new constellation: 25 stars joined */}
          <polyline points={ARC.map((s) => `${s.x},${s.y - 8}`).join(' ')} fill="none" stroke="#a8dfff" strokeOpacity="0.4" strokeWidth="0.8" />
          {ARC.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y - 8} r={s.r} fill="#e9f2fc" />
          ))}
          <path d={sparklePath(120, 14, 7)} fill="#fff3c4" />
          {/* castle on a hill */}
          <path d="M0 110 Q120 70 240 110 Z" fill="#0e2348" />
          <g fill="#081428">
            <rect x="96" y="66" width="48" height="26" />
            <rect x="88" y="54" width="12" height="38" />
            <rect x="140" y="54" width="12" height="38" />
            <rect x="113" y="46" width="14" height="46" />
            <path d="M86 54 L94 42 L102 54 Z M138 54 L146 42 L154 54 Z M111 46 L120 30 L129 46 Z" />
          </g>
          {[94, 120, 146].map((x, i) => (
            <rect key={x} x={x - 2} y={i === 1 ? 58 : 64} width="4" height="6" rx="2" fill="#f2c66d" />
          ))}
          <path d="M120 30 V22 L128 25 L120 28" fill="#f4a6c0" />
        </>
      );
  }
  return (
    <svg viewBox="0 0 240 110" aria-hidden="true" focusable="false">
      {art}
      {frame}
    </svg>
  );
}
