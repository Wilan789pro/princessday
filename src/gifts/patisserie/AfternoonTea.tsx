import { useEffect, useRef, useState, type ReactElement } from 'react';
import { RotateCcw } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { sparklePath } from '../../avatar/parts';
import { teaBlessings, teaCopy as T } from '../../content/patisserie';
import type { GiftBodyProps } from '../registry';
import { PaperCard } from '../shared/PaperCard';
import { SwatchRow } from '../shared/SwatchRow';
import { createStore, isObj, oneOf } from '../shared/store';
import { Topping } from './DessertArt';
import '../shared/shared.css';
import './patisserie.css';

export const CUPS = ['rose', 'gilded', 'cornflower', 'mint', 'lilac'] as const;
export type CupId = (typeof CUPS)[number];

/** #9 her favourite teacup (device only). */
export const teaStore = createStore('prism:tea:v1', (raw) => ({ cup: oneOf(CUPS, isObj(raw) ? raw.cup : null, 'rose') }), () => ({ cup: 'rose' as CupId }));

const POUR_MS = 2600;

/** A different blessing from the last one. */
export function nextBlessing(prev: number, rnd: () => number = Math.random): number {
  const n = teaBlessings.length;
  const step = 1 + Math.floor(rnd() * (n - 1));
  return prev < 0 ? Math.floor(rnd() * n) : (prev + step) % n;
}

/** #9 A ROYAL AFTERNOON TEA – choose a cup, the pot pours, steam rises, a tiered stand appears, and a little blessing. */
export default function AfternoonTea({ reduced }: GiftBodyProps) {
  const [cup, setCup] = useState<CupId>(() => teaStore.load().cup);
  const [phase, setPhase] = useState<'idle' | 'pouring' | 'poured'>('idle');
  const [pour, setPour] = useState(0);
  const [blessing, setBlessing] = useState(-1);
  const timer = useRef(0);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const choose = (c: CupId) => {
    setCup(c);
    teaStore.save({ cup: c });
    setPhase('idle');
  };

  const pourTea = () => {
    audio.init();
    clearTimeout(timer.current);
    setPour((n) => n + 1);
    setBlessing((b) => nextBlessing(b));
    if (reduced) {
      setPhase('poured');
      audio.chime(4);
      return;
    }
    setPhase('pouring');
    audio.swell(2);
    timer.current = window.setTimeout(() => {
      setPhase('poured');
      [3, 5].forEach((n, i) => setTimeout(() => audio.chime(n), i * 180));
    }, POUR_MS);
  };

  useEffect(() => {
    if (phase === 'poured') card.current?.scrollIntoView?.({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, [phase, reduced]);

  const cupOpts = CUPS.map((c) => ({
    key: c,
    name: `${T.cups[c]} teacup`,
    caption: T.cups[c],
    selected: cup === c,
    thumb: (
      <svg viewBox="196 160 74 56" aria-hidden="true" focusable="false">
        <Cup id={c} />
      </svg>
    ),
  }));

  const filled = phase !== 'idle';
  return (
    <div className="gx at">
      <p className="gx__lead serif">{T.lead}</p>
      <div className={`gx__stage at-stage at--${phase} ${reduced ? 'is-still' : ''}`}>
        <svg key={pour} viewBox="0 0 340 260" role="img" aria-label={T.stage(T.cups[cup], phase === 'poured')}>
          <defs>
            <linearGradient id="at-wall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3b2a4a" />
              <stop offset="1" stopColor="#5e3f58" />
            </linearGradient>
            <radialGradient id="at-lamp" cx="0.5" cy="0.2" r="0.7">
              <stop offset="0" stopColor="#ffd89a" stopOpacity="0.45" />
              <stop offset="1" stopColor="#ffd89a" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="340" height="260" fill="url(#at-wall)" />
          <rect width="340" height="260" fill="url(#at-lamp)" />
          {/* window with stars */}
          <rect x="24" y="18" width="70" height="80" rx="35" fill="#0c2241" stroke="#c99556" strokeWidth="3" />
          <path d="M59 18 V98 M24 62 H94" stroke="#c99556" strokeWidth="2" />
          <path d={sparklePath(42, 40, 4)} fill="#fff3c4" />
          <path d={sparklePath(78, 80, 3)} fill="#e9f2fc" />
          {/* tablecloth */}
          <path d="M0 200 Q170 180 340 200 V260 H0 Z" fill="#fbf3e2" />
          <path d={`M0 200 ${Array.from({ length: 17 }, () => 'q10 10 20 0').join(' ')}`} fill="none" stroke="#e7c8d2" strokeWidth="3" transform="translate(0 4)" />

          {/* tiered stand */}
          <g className="at-stand">
            <Stand />
          </g>

          {/* teapot */}
          <g className="at-pot">
            <Teapot />
          </g>
          {/* the stream of tea */}
          {filled && <path className="at-stream" d="M167 134 Q196 140 228 182" fill="none" stroke="#b9743a" strokeWidth="4" strokeLinecap="round" pathLength={1} />}

          {/* cup */}
          <Cup id={cup} />
          <ellipse className={`at-tea ${filled ? 'is-full' : ''}`} cx="232" cy="181" rx="22" ry="4.6" fill="#b9743a" />
          {phase === 'poured' && (
            <g className="at-steam" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
              {[-10, 0, 10].map((x, i) => (
                <path key={x} d={`M${232 + x} 172 q-6 -10 0 -18 q6 -8 0 -18`} style={{ animationDelay: `${i * 0.5}s` }} />
              ))}
            </g>
          )}
        </svg>
      </div>

      <SwatchRow id="at-cups" label={T.cupsLabel} options={cupOpts} onPick={(k) => choose(k as CupId)} />

      <div className="gx__actions">
        <button type="button" className={`btn ${phase === 'poured' ? 'btn--ghost' : 'btn--gold'}`} onClick={pourTea} disabled={phase === 'pouring'}>
          {phase === 'poured' && <RotateCcw size={18} aria-hidden="true" />} {phase === 'pouring' ? T.pouring : phase === 'poured' ? T.again : T.pour}
        </button>
      </div>

      <div ref={card} aria-live="polite">
        {phase === 'poured' && blessing >= 0 && (
          <PaperCard className="at-card" title={T.blessingLabel}>
            <p>{teaBlessings[blessing]}</p>
          </PaperCard>
        )}
      </div>
    </div>
  );
}

function Teapot() {
  return (
    <g>
      <path d="M128 108 Q150 104 160 96 Q166 92 168 98 Q160 112 140 128 Z" fill="#f4f1fb" stroke="#9c8cc2" strokeWidth="2" />
      <path d="M48 112 Q30 116 32 134 Q34 150 52 148" fill="none" stroke="#9c8cc2" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="90" cy="130" rx="46" ry="38" fill="#f4f1fb" stroke="#9c8cc2" strokeWidth="2" />
      <path d="M52 124 Q90 136 128 124" fill="none" stroke="#f4a6c0" strokeWidth="5" />
      {[66, 90, 114].map((x) => (
        <circle key={x} cx={x} cy={144} r="5" fill="#f4a6c0" opacity="0.8" />
      ))}
      <ellipse cx="90" cy="94" rx="28" ry="7" fill="#e4dcf3" stroke="#9c8cc2" strokeWidth="2" />
      <circle cx="90" cy="84" r="6" fill="#f2c66d" stroke="#b8892f" strokeWidth="1.5" />
      <ellipse cx="74" cy="116" rx="9" ry="14" fill="#fff" opacity="0.6" transform="rotate(20 74 116)" />
    </g>
  );
}

/** Cup on its saucer, centred at x 232, the rim at y 180. */
export function Cup({ id }: { id: CupId }): ReactElement {
  const look = {
    rose: { body: '#fdf3f6', line: '#d06a8b', deco: 'rose' },
    gilded: { body: '#ffffff', line: '#c9963a', deco: 'gold' },
    cornflower: { body: '#f4f8ff', line: '#3f6fc2', deco: 'blue' },
    mint: { body: '#eefaf3', line: '#5aae80', deco: 'stripes' },
    lilac: { body: '#f6f0ff', line: '#8b6fc4', deco: 'dots' },
  }[id];
  return (
    <g>
      <ellipse cx="232" cy="208" rx="36" ry="7" fill={look.body} stroke={look.line} strokeWidth="1.5" />
      <path d="M260 186 Q276 186 274 196 Q272 206 256 202" fill="none" stroke={look.line} strokeWidth="4" strokeLinecap="round" />
      <path d="M208 180 Q210 206 232 206 Q254 206 256 180 Z" fill={look.body} stroke={look.line} strokeWidth="1.8" />
      {look.deco === 'gold' && <path d="M209 184 Q232 190 255 184" stroke="#e1b04f" strokeWidth="3" fill="none" />}
      {look.deco === 'rose' && [218, 232, 246].map((x) => <circle key={x} cx={x} cy={194} r="3.4" fill="#f4a6c0" stroke="#d06a8b" strokeWidth="0.8" />)}
      {look.deco === 'blue' && [218, 232, 246].map((x) => (
        <g key={x} fill="#6f9be0">
          {[0, 90, 180, 270].map((a) => (
            <circle key={a} cx={x + Math.cos((a * Math.PI) / 180) * 2.6} cy={194 + Math.sin((a * Math.PI) / 180) * 2.6} r="1.8" />
          ))}
        </g>
      ))}
      {look.deco === 'stripes' && [214, 222, 230, 238, 246].map((x) => <path key={x} d={`M${x} 183 Q${x + 2} 196 ${x + 4} 203`} stroke="#8fd3ae" strokeWidth="2.4" />)}
      {look.deco === 'dots' && [[216, 188], [228, 196], [240, 188], [248, 197], [222, 200], [236, 202]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2" fill="#b79cf0" />)}
      <ellipse cx="232" cy="180" rx="24" ry="5.4" fill="#fff" stroke={look.line} strokeWidth="1.8" />
    </g>
  );
}

function Stand() {
  const plate = (y: number, r: number) => <ellipse cx="300" cy={y} rx={r} ry={r * 0.22} fill="#ffffff" stroke="#c9963a" strokeWidth="1.5" />;
  return (
    <g>
      <path d="M300 92 V204" stroke="#c9963a" strokeWidth="3" />
      <circle cx="300" cy="88" r="5" fill="#f2c66d" stroke="#b8892f" />
      {plate(204, 36)}
      {plate(160, 28)}
      {plate(118, 21)}
      {/* treats */}
      {[[282, 196], [300, 194], [318, 196]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <Topping id="macarons" />
        </g>
      ))}
      {[[288, 152], [312, 152]].map(([x, y]) => (
        <g key={x}>
          <path d={`M${x - 8} ${y - 6} L${x + 8} ${y - 6} L${x + 6} ${y + 4} L${x - 6} ${y + 4} Z`} fill="#d06a8b" />
          <ellipse cx={x} cy={y - 8} rx="9" ry="6" fill="#ffd8e4" />
          <circle cx={x} cy={y - 14} r="2.6" fill="#c8102e" />
        </g>
      ))}
      <g transform="translate(300 110)">
        <Topping id="berries" />
      </g>
    </g>
  );
}
