import { useState } from 'react';
import { audio } from '../../audio/AudioEngine';
import { sparklePath } from '../../avatar/parts';
import { personal } from '../../content/personal';
import { nextChapterCopy as T } from '../../content/heart';
import type { GiftBodyProps } from '../registry';
import { PaperCard } from '../shared/PaperCard';
import '../shared/shared.css';
import './heart.css';

/** Soft, invented lands – a map of "everywhere", not of one real place. */
const LANDS = [
  'M30 70 Q40 40 76 44 Q104 46 112 64 Q120 82 100 96 Q90 112 70 108 Q44 112 34 96 Q22 86 30 70 Z',
  'M74 126 Q90 116 102 130 Q112 150 100 176 Q92 194 82 186 Q70 168 72 148 Q70 134 74 126 Z',
  'M150 50 Q170 30 204 38 Q236 34 258 52 Q282 62 276 86 Q270 106 246 110 Q226 126 204 118 Q180 124 164 108 Q142 96 146 76 Q142 60 150 50 Z',
  'M168 132 Q186 124 200 136 Q214 150 206 172 Q196 190 180 182 Q164 170 166 152 Q160 140 168 132 Z',
  'M244 148 Q260 138 280 146 Q292 158 282 170 Q266 178 252 172 Q238 162 244 148 Z',
  'M124 24 Q132 18 140 24 Q142 32 134 34 Q124 32 124 24 Z',
];
const PIN = { x: 214, y: 78 };

/** #15 THE NEXT CHAPTER – a softly lit map, one glowing pin, and her words (personal.nextChapter). */
export default function NextChapter({ reduced }: GiftBodyProps) {
  const [sparkle, setSparkle] = useState(0);
  const place = personal.nextChapter.placeName || T.somewhere;
  const touch = () => {
    setSparkle((n) => n + 1);
    audio.init();
    [3, 5, 7].forEach((n, i) => setTimeout(() => audio.chime(n), i * 140));
  };
  return (
    <div className={`gx nc ${reduced ? 'is-still' : ''}`}>
      <p className="gx__lead serif">{T.lead}</p>
      <div className="gx__stage nc-stage">
        <svg viewBox="0 0 300 210" role="img" aria-label={T.mapLabel(place)}>
          <defs>
            <radialGradient id="nc-sea" cx="0.7" cy="0.38" r="0.8">
              <stop offset="0" stopColor="#2c5a7a" />
              <stop offset="1" stopColor="#0c2240" />
            </radialGradient>
            <radialGradient id="nc-glow" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.85" />
              <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="300" height="210" fill="url(#nc-sea)" />
          {/* lines of latitude and longitude */}
          <g fill="none" stroke="#9fd0f0" strokeOpacity="0.14" strokeWidth="0.8">
            {[40, 80, 120, 160].map((y) => (
              <path key={y} d={`M0 ${y} Q150 ${y + 10} 300 ${y}`} />
            ))}
            {[50, 100, 150, 200, 250].map((x) => (
              <path key={x} d={`M${x} 0 Q${x + (x - 150) * 0.1} 105 ${x} 210`} />
            ))}
          </g>
          {LANDS.map((d, i) => (
            <g key={i}>
              <path d={d} fill="#e9d8b0" opacity="0.92" />
              <path d={d} fill="none" stroke="#c9a46a" strokeWidth="1.2" strokeDasharray="2 2" opacity="0.6" />
            </g>
          ))}
          {/* little hills and trees */}
          <g fill="#b8c98a" opacity="0.8">
            <path d="M58 78 l6 -8 l6 8 Z M186 70 l7 -9 l7 9 Z M236 92 l6 -7 l6 7 Z M88 150 l5 -7 l5 7 Z" />
          </g>
          {/* compass rose */}
          <g transform="translate(40 172)" opacity="0.75">
            <circle r="16" fill="none" stroke="#f2c66d" strokeWidth="1" />
            <path d="M0 -20 L4 0 L0 20 L-4 0 Z" fill="#f2c66d" />
            <path d="M-20 0 L0 -3 L20 0 L0 3 Z" fill="#f2c66d" opacity="0.6" />
          </g>
          {/* a dotted way across the sea to the pin */}
          <path d={`M96 150 Q140 120 ${PIN.x - 6} ${PIN.y + 10}`} fill="none" stroke="#fff3c4" strokeWidth="1.4" strokeDasharray="2 4" strokeLinecap="round" opacity="0.7" className="nc-way" pathLength={1} />
          {/* the pin */}
          <g className="nc-pin">
            <circle className="nc-glow" cx={PIN.x} cy={PIN.y} r="30" fill="url(#nc-glow)" />
            <ellipse cx={PIN.x} cy={PIN.y + 2} rx="5" ry="2" fill="#000" opacity="0.25" />
            <path d={`M${PIN.x} ${PIN.y} C${PIN.x - 3} ${PIN.y - 8} ${PIN.x - 10} ${PIN.y - 12} ${PIN.x - 10} ${PIN.y - 20} a10 10 0 0 1 20 0 C${PIN.x + 10} ${PIN.y - 12} ${PIN.x + 3} ${PIN.y - 8} ${PIN.x} ${PIN.y} Z`} fill="#e0475b" stroke="#fff3c4" strokeWidth="1.4" />
            <circle cx={PIN.x} cy={PIN.y - 20} r="4" fill="#fff3c4" />
          </g>
          <g key={sparkle} className={sparkle ? 'nc-burst' : 'nc-burst is-idle'}>
            {[[-22, -30], [18, -40], [26, -12], [-26, -6], [0, -50]].map(([dx, dy], i) => (
              <path key={i} d={sparklePath(PIN.x + dx, PIN.y + dy, 4 - (i % 2))} fill="#fff3c4" />
            ))}
          </g>
        </svg>
        <button type="button" className="nc-pin-btn" style={{ left: `${(PIN.x / 300) * 100}%`, top: `${((PIN.y - 14) / 210) * 100}%` }} onClick={touch} aria-label={T.pin} />
      </div>

      <PaperCard
        className="nc-card"
        title={
          <>
            <span className="nc-kicker mono">{T.destination}</span>
            {place.charAt(0).toUpperCase() + place.slice(1)}
          </>
        }
      >
        {personal.nextChapter.message.split(/\n{2,}/).map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </PaperCard>
    </div>
  );
}
