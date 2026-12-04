import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { sparklePath } from '../../avatar/parts';
import { thailandCopy as T } from '../../content/world';
import type { GiftBodyProps } from '../registry';
import { SceneFrame, type SceneLayer } from '../shared/SceneFrame';
import '../shared/shared.css';
import './world.css';

/** One full-bleed layer (viewBox 0 0 300 300, sliced to the frame). */
const L = (depth: number, children: ReactNode): SceneLayer => ({
  depth,
  node: (
    <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" focusable="false">
      {children}
    </svg>
  ),
});

const sky = (id: string, stops: [string, string, string]) => (
  <>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={stops[0]} />
        <stop offset="0.6" stopColor={stops[1]} />
        <stop offset="1" stopColor={stops[2]} />
      </linearGradient>
    </defs>
    <rect width="300" height="300" fill={`url(#${id})`} />
  </>
);

function Lantern({ x, y, s = 1, i }: { x: number; y: number; s?: number; i: number }) {
  return (
    <g className="th-lantern" style={{ ['--i' as string]: i }}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <circle r="16" fill="url(#th-lg)" />
        <path d="M-6 -8 Q0 -11 6 -8 L5 7 Q0 9 -5 7 Z" fill="#ffb347" />
        <path d="M-3 4 Q0 6 3 4 L2.4 7 H-2.4 Z" fill="#fff3c4" />
      </g>
    </g>
  );
}

const PANELS: (() => SceneLayer[])[] = [
  // lanterns over the water
  () => [
    L(0, (
      <>
        {sky('th1', ['#0b1536', '#2a2a5a', '#5a3a6a'])}
        {[[30, 40], [90, 20], [160, 46], [240, 26], [276, 70], [60, 90]].map(([x, y], i) => (
          <path key={i} d={sparklePath(x, y, 2.2)} fill="#fff3c4" />
        ))}
      </>
    )),
    L(0.25, <path d="M0 200 Q50 186 100 196 T200 190 T300 198 V300 H0 Z" fill="#1a1838" />),
    L(0.45, (
      <>
        <rect y="206" width="300" height="94" fill="#141a3a" />
        {[[70, 230], [150, 250], [214, 236], [110, 272], [250, 266]].map(([x, y], i) => (
          <ellipse key={i} className="th-glint" style={{ ['--i' as string]: i }} cx={x} cy={y} rx="10" ry="2" fill="#ffcf7a" opacity="0.5" />
        ))}
      </>
    )),
    L(0.8, (
      <>
        <defs>
          <radialGradient id="th-lg" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffd98a" stopOpacity="0.7" />
            <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <Lantern x={60} y={150} i={0} />
        <Lantern x={118} y={104} s={0.8} i={1} />
        <Lantern x={170} y={160} s={1.1} i={2} />
        <Lantern x={214} y={92} s={0.7} i={3} />
        <Lantern x={250} y={140} i={4} />
        <Lantern x={88} y={60} s={0.6} i={5} />
        <Lantern x={190} y={44} s={0.5} i={6} />
      </>
    )),
  ],
  // the longtail boat at the limestone cliffs
  () => [
    L(0, sky('th2', ['#7ad0f0', '#bfeaf6', '#fff0d0'])),
    L(0.2, (
      <>
        <path d="M150 210 V120 Q152 70 176 64 Q196 60 200 100 Q206 70 226 74 Q244 80 240 130 V210 Z" fill="#6a8a7a" />
        <path d="M176 64 Q188 70 186 100 M226 74 Q232 90 230 120" stroke="#4a6a5a" strokeWidth="3" fill="none" />
        <path d="M170 70 Q180 60 196 70 Q186 74 170 70 Z M220 78 Q232 70 240 84 Q228 84 220 78 Z" fill="#4a8a4a" />
      </>
    )),
    L(0.4, (
      <>
        <path d="M0 196 H300 V300 H0 Z" fill="#2fc4c0" />
        <path d="M0 214 H300" stroke="#7fe6dc" strokeWidth="2" opacity="0.6" />
        <path d="M0 252 Q80 236 150 246 T300 240 V300 H0 Z" fill="#f2deb0" />
      </>
    )),
    L(0.7, (
      <g className="th-bob">
        <path d="M48 222 Q90 240 176 228 L198 204 L184 222 Q100 232 52 214 Z" fill="#8a4a2a" />
        <path d="M60 218 Q100 226 176 220" stroke="#f2c66d" strokeWidth="2" fill="none" />
        <path d="M196 206 L200 196" stroke="#d84a78" strokeWidth="3" strokeLinecap="round" />
        <path d="M188 210 q4 -6 10 -6" stroke="#f4a6c0" strokeWidth="2" fill="none" />
        <path d="M92 216 V196 H140 V220" fill="#f6f0e0" stroke="#8a6a3c" strokeWidth="1.5" />
        <path d="M86 198 Q116 186 146 198 Z" fill="#c8283e" />
      </g>
    )),
    L(1, (
      <g>
        <path d="M268 300 Q262 220 278 160" stroke="#6a4a2a" strokeWidth="6" fill="none" />
        <path d="M278 160 Q250 150 230 170 Q254 160 278 160 Q262 136 238 132 Q264 142 278 160 Q290 138 300 136 V176 Q290 162 278 160 Z" fill="#3a7a3a" />
      </g>
    )),
  ],
  // the night market
  () => [
    L(0, (
      <>
        {sky('th3', ['#141838', '#2a2050', '#4a2a50'])}
        {[[40, 30], [130, 20], [220, 40], [280, 16]].map(([x, y], i) => (
          <path key={i} d={sparklePath(x, y, 2)} fill="#fff3c4" />
        ))}
      </>
    )),
    L(0.3, (
      <>
        <path d="M0 150 H300 V300 H0 Z" fill="#2a1e30" />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${10 + i * 98} 120)`}>
            <path d="M0 30 L42 6 L84 30 Z" fill={['#c8283e', '#e0a030', '#2a8a7a'][i]} />
            <rect x="6" y="30" width="72" height="60" fill="#3a2a3a" />
            <rect x="6" y="70" width="72" height="20" fill="#5a3a2a" />
          </g>
        ))}
      </>
    )),
    L(0.55, (
      <>
        <path d="M0 96 Q75 126 150 100 T300 104" stroke="#2a2a3a" strokeWidth="1.2" fill="none" />
        {Array.from({ length: 13 }, (_, i) => {
          const x = i * 25;
          const y = 96 + Math.sin((i / 12) * Math.PI * 2) * 12 + 4;
          return <circle key={i} className="th-bulb" style={{ ['--i' as string]: i % 4 }} cx={x} cy={y} r="4" fill={['#ffcf7a', '#f4a6c0', '#fff3c4', '#ffb05a'][i % 4]} />;
        })}
      </>
    )),
    L(0.85, (
      <>
        {/* warm pools of light on the street */}
        <rect y="238" width="300" height="62" fill="#3a2832" />
        {[60, 160, 246].map((x) => (
          <ellipse key={x} cx={x} cy="262" rx="40" ry="10" fill="#ffcf7a" opacity="0.1" />
        ))}
        {[[20, 286], [92, 276], [130, 292], [204, 280], [276, 290]].map(([x, y]) => (
          <rect key={x} x={x} y={y} width="26" height="7" rx="3.5" fill="#4a3640" />
        ))}
        <g transform="translate(0 18)">
        {/* skewers, a steaming pan and a bowl of something sweet */}
        <rect x="18" y="212" width="90" height="10" rx="3" fill="#8a5a3a" />
        {[30, 48, 66, 84].map((x) => (
          <g key={x}>
            <path d={`M${x} 214 V180`} stroke="#d8b080" strokeWidth="2" />
            {[184, 192, 200].map((y) => (
              <circle key={y} cx={x} cy={y} r="4.4" fill={y === 192 ? '#6a9a3a' : '#b0602a'} />
            ))}
          </g>
        ))}
        <ellipse cx="160" cy="214" rx="34" ry="8" fill="#2a2a2a" />
        <path d="M128 212 Q160 236 192 212 Z" fill="#3a3a3a" />
        <g className="th-steam" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.7">
          <path d="M150 200 q-6 -10 0 -18 q6 -8 0 -18" />
          <path d="M168 200 q-6 -10 0 -18 q6 -8 0 -18" />
        </g>
        <path d="M222 206 Q246 232 270 206 Z" fill="#f6f0e0" stroke="#c9963a" strokeWidth="1.5" />
        <ellipse cx="246" cy="204" rx="22" ry="6" fill="#fff8e8" />
        <path d="M236 202 Q246 192 258 200 Q246 206 236 202 Z" fill="#ffc94a" />
        </g>
      </>
    )),
  ],
  // a generic golden temple at evening
  () => [
    L(0, sky('th4', ['#f4a67a', '#f8c89a', '#ffe8c0'])),
    L(0.25, (
      <>
        <circle cx="230" cy="90" r="26" fill="#fff3c4" opacity="0.8" />
        <path d="M0 200 Q80 186 150 194 T300 190 V300 H0 Z" fill="#c98a5a" opacity="0.6" />
      </>
    )),
    L(0.5, (
      <g fill="#d9a53a">
        <path d="M150 34 L154 70 Q170 90 170 116 H130 Q130 90 146 70 Z" />
        <path d="M128 116 H172 L178 128 H122 Z" />
        <path d="M110 128 H190 V210 H110 Z" fill="#c9922a" />
        <path d="M96 210 H204 L214 226 H86 Z" />
        <path d="M70 168 L76 128 L82 168 Z M218 168 L224 128 L230 168 Z" />
        <path d="M62 168 H90 V226 H62 Z M210 168 H238 V226 H210 Z" fill="#c9922a" />
        <path d="M136 210 V172 Q150 156 164 172 V210 Z" fill="#7a4a2a" />
        {[0, 1, 2].map((i) => (
          <path key={i} d={sparklePath(150 + (i - 1) * 56, 60 + i * 14, 3)} fill="#fff6c4" />
        ))}
      </g>
    )),
    L(0.9, (
      <>
        <path d="M0 226 H300 V300 H0 Z" fill="#5a3a3a" />
        <path d="M0 240 H300" stroke="#7a5a4a" strokeWidth="2" />
        {[30, 270].map((x) => (
          <g key={x}>
            <path d={`M${x} 300 V250`} stroke="#3a2a2a" strokeWidth="4" />
            <circle cx={x} cy="246" r="7" fill="#ffcf7a" className="th-bulb" />
          </g>
        ))}
      </>
    )),
  ],
  // a tropical sunset
  () => [
    L(0, sky('th5', ['#5a3a8a', '#f26a5a', '#ffc070'])),
    L(0.2, <circle className="th-sun" cx="150" cy="186" r="40" fill="#fff0a8" />),
    L(0.45, (
      <>
        <path d="M0 190 H300 V300 H0 Z" fill="#7a3a6a" />
        <path d="M120 200 H180 M106 214 H194 M128 230 H172 M140 248 H160" stroke="#ffd08a" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
      </>
    )),
    L(1, (
      <>
        <path d="M0 300 V256 Q60 244 110 262 Q60 270 0 300 Z" fill="#2a1830" />
        <path d="M34 270 Q30 200 50 150" stroke="#2a1830" strokeWidth="6" fill="none" />
        <path d="M50 150 Q24 140 4 162 Q28 150 50 150 Q36 124 10 122 Q38 130 50 150 Q66 124 92 128 Q66 134 50 150 Q78 146 96 168 Q74 154 50 150 Z" fill="#2a1830" />
        <path d="M200 120 q6 -5 12 0 q6 -5 12 0 M236 140 q4 -4 8 0 q4 -4 8 0" stroke="#2a1830" strokeWidth="2" fill="none" />
      </>
    )),
  ],
];

/** #12 THE THAILAND CHAPTER – an illustrated journey in five pages; no photos, nothing claimed. */
export default function ThailandChapter({ reduced }: GiftBodyProps) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(0);
  const touch = useRef<number | null>(null);
  const n = PANELS.length;
  const panel = T.panels[i];

  const go = (to: number) => {
    if (to < 0 || to >= n || to === i) return;
    setDir(to > i ? 1 : -1);
    setI(to);
    audio.tick(0);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') go(i + 1);
    else if (e.key === 'ArrowLeft') go(i - 1);
  };

  return (
    <div className="gx th">
      <p className="gx__lead serif">{T.lead}</p>
      <div
        className={`th-book ${reduced ? 'is-still' : ''}`}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          touch.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (touch.current === null) return;
          const dx = e.clientX - touch.current;
          touch.current = null;
          if (Math.abs(dx) > 50) go(dx < 0 ? i + 1 : i - 1);
        }}
      >
        <div key={i} className={`th-page ${reduced ? '' : dir > 0 ? 'th-page--fwd' : dir < 0 ? 'th-page--back' : ''}`}>
          <SceneFrame layers={PANELS[i]()} label={panel.title} reduced={reduced} ratio="1 / 1" className="th-scene" />
          <div className="th-caption">
            <h3 className="serif th-title">{panel.title}</h3>
            <p className="serif">{panel.caption}</p>
          </div>
        </div>
      </div>
      <div className="lg-nav th-nav">
        <button type="button" className="btn btn--ghost btn--small" onClick={() => go(i - 1)} aria-disabled={i === 0} aria-label={T.prev}>
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <p className="gx__note th-count" aria-live="polite">
          {T.count(i + 1, n)}
        </p>
        {i < n - 1 ? (
          <button type="button" className="btn btn--gold btn--small" onClick={() => go(i + 1)} aria-label={T.next}>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        ) : (
          <button type="button" className="btn btn--ghost btn--small" onClick={() => go(0)} aria-label={T.again}>
            <RotateCcw size={18} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
