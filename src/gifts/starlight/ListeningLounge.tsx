import { useMemo, useState } from 'react';
import { ExternalLink, Lamp, LampDesk, Play, SkipBack, SkipForward } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { sparklePath } from '../../avatar/parts';
import { TRACKS, embedUrl, trackById, watchUrl, type Track } from '../../content/music';
import { loungeCopy as T } from '../../content/starlight';
import type { GiftBodyProps } from '../registry';
import { takeLoungeQueue, type LoungeQueue } from './mixtape';
import '../shared/shared.css';
import './starlight.css';

/** Sleeve colours per album – plain colours and shapes, no artwork. */
export const SLEEVES: Record<string, { bg: string; ink: string }> = {
  'Up All Night': { bg: '#c8283e', ink: '#fff3e0' },
  'Take Me Home': { bg: '#3f6fc2', ink: '#fff3e0' },
  Single: { bg: '#f08ab0', ink: '#2a1830' },
  'Midnight Memories': { bg: '#3a2a2a', ink: '#f2c66d' },
  Four: { bg: '#1f7a72', ink: '#fff3e0' },
  'Made in the A.M.': { bg: '#efe4cf', ink: '#3a2a2a' },
};

/** Screen position inside the room (viewBox 0 0 360 400). */
const SCREEN = { x: 108, y: 42, w: 230, h: 129.4 };
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

export function Sleeve({ track, i }: { track: Track; i: number }) {
  const s = SLEEVES[track.album] ?? SLEEVES.Single;
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true" focusable="false">
      <circle cx="40" cy="30" r="22" fill="#141018" />
      <circle cx="40" cy="30" r="15" fill="none" stroke="#2c2630" strokeWidth="1" />
      <circle cx="40" cy="30" r="6" fill={s.ink} />
      <rect x="2" y="4" width="44" height="52" rx="2" fill={s.bg} />
      {i % 3 === 0 && <circle cx="24" cy="30" r="13" fill="none" stroke={s.ink} strokeWidth="1.6" opacity="0.7" />}
      {i % 3 === 1 && <path d="M8 44 L24 14 L40 44 Z" fill="none" stroke={s.ink} strokeWidth="1.6" opacity="0.7" />}
      {i % 3 === 2 && <path d={sparklePath(24, 30, 12)} fill={s.ink} opacity="0.75" />}
      <path d="M8 50 h30" stroke={s.ink} strokeWidth="1.4" opacity="0.5" />
    </svg>
  );
}

/** #21 THE ONE DIRECTION LISTENING LOUNGE – records on a shelf, a turntable, a screen in the room; nothing loads until she taps. */
export default function ListeningLounge({ reduced }: GiftBodyProps) {
  const [tape, setTape] = useState<LoungeQueue | null>(() => takeLoungeQueue());
  const queue = useMemo(() => (tape ? tape.tracks.map(trackById).filter((t): t is Track => !!t) : [...TRACKS]), [tape]);
  const [at, setAt] = useState<number | null>(() => (tape ? 0 : null));
  const [loaded, setLoaded] = useState(false);
  const [dim, setDim] = useState(false);
  const current = at === null ? null : queue[at] ?? null;

  const play = (i: number) => {
    setAt(i);
    setLoaded(true);
    audio.init();
    audio.tick(0);
  };
  const step = (by: 1 | -1) => {
    if (!queue.length) return;
    play(((at ?? 0) + by + queue.length) % queue.length);
  };
  const leaveTape = () => {
    setTape(null);
    setAt(null);
    setLoaded(false);
  };

  return (
    <div className={`gx ll ${dim ? 'is-dim' : ''} ${reduced ? 'is-still' : ''}`}>
      <p className="gx__lead serif">{T.lead}</p>
      {tape && (
        <p className="ll-tape mono">
          {T.queueTape(tape.name)}{' '}
          <button type="button" className="gx__link ll-tape__all" onClick={leaveTape}>
            {T.allSongs}
          </button>
        </p>
      )}
      <div className={`gx__stage ll-stage ${loaded ? 'is-playing' : ''}`}>
        <Room playing={loaded && !!current} label={T.roomLabel(loaded && current ? current.title : null, dim)} />
        <div className="ll-screen" style={{ left: pct(SCREEN.x, 360), top: pct(SCREEN.y, 400), width: pct(SCREEN.w, 360), height: pct(SCREEN.h, 400) }}>
          {current && loaded ? (
            <iframe
              key={current.id}
              src={embedUrl(current.id)}
              title={T.player(current.title)}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : current ? (
            <button type="button" className="ll-screen__play" onClick={() => play(at ?? 0)}>
              <Play size={22} aria-hidden="true" /> {T.play(current.title)}
            </button>
          ) : (
            <p className="ll-screen__idle serif">{T.nothing}</p>
          )}
        </div>
      </div>

      {current && (
        <div className="ll-now">
          <p className="ll-now__title serif" aria-live="polite">
            {loaded ? T.playing(current.title) : current.title}
          </p>
          <p className="gx__note">
            {current.album} · {T.kinds[current.kind]} ·{' '}
            <a className="ll-yt" href={watchUrl(current.id)} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={13} aria-hidden="true" /> {T.open}
            </a>
          </p>
        </div>
      )}

      <div className="gx__actions ll-controls">
        <button type="button" className="btn btn--ghost btn--small" onClick={() => step(-1)} aria-label={T.prev}>
          <SkipBack size={18} aria-hidden="true" />
        </button>
        <button type="button" className="btn btn--ghost btn--small" onClick={() => step(1)} aria-label={T.next}>
          <SkipForward size={18} aria-hidden="true" />
        </button>
        <button type="button" className="btn btn--ghost btn--small" aria-pressed={dim} onClick={() => setDim((d) => !d)}>
          {dim ? <Lamp size={16} aria-hidden="true" /> : <LampDesk size={16} aria-hidden="true" />} {dim ? T.brighten : T.dim}
        </button>
      </div>

      <section className="ll-shelf" aria-labelledby="ll-shelf-title">
        <h3 id="ll-shelf-title" className="gx__label">
          {T.shelf}
        </h3>
        <ul className="ll-records" role="list">
          {queue.map((t, i) => (
            <li key={t.id}>
              <button type="button" className="ll-record" aria-pressed={at === i && loaded} aria-label={T.play(t.title)} onClick={() => play(i)}>
                <Sleeve track={t} i={i} />
                <span className="ll-record__title">{t.title}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="gx__note">{T.source}</p>
      </section>
    </div>
  );
}

/** The lounge at night (viewBox 0 0 360 400). */
function Room({ playing, label }: { playing: boolean; label: string }) {
  const bulbs = Array.from({ length: 15 }, (_, i) => ({ x: 8 + i * 24.5, y: 14 + Math.sin((i / 14) * Math.PI) * 12 }));
  return (
    <svg viewBox="0 0 360 400" role="img" aria-label={label}>
      <defs>
        <linearGradient id="ll-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2148" />
          <stop offset="1" stopColor="#3d2c55" />
        </linearGradient>
        <radialGradient id="ll-lamp" cx="0.2" cy="0.55" r="0.6">
          <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.28" />
          <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ll-screen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0c1a36" />
          <stop offset="1" stopColor="#1e2c5a" />
        </linearGradient>
      </defs>
      <rect width="360" height="400" fill="url(#ll-wall)" />
      <rect width="360" height="400" fill="url(#ll-lamp)" />
      <path d="M0 300 H360 V400 H0 Z" fill="#2a1e30" />
      <ellipse cx="220" cy="372" rx="150" ry="22" fill="#5a3a5a" opacity="0.7" />

      {/* window with stars */}
      <g>
        <path d="M14 140 V70 a35 35 0 0 1 70 0 V140 Z" fill="#0a1634" stroke="#c99556" strokeWidth="3" />
        <path d="M49 36 V140 M14 92 H84" stroke="#c99556" strokeWidth="2" />
        <circle cx="68" cy="62" r="7" fill="#fff3c4" />
        <circle cx="71" cy="60" r="6" fill="#0a1634" />
        {[[28, 58, 2.6], [36, 112, 2], [70, 120, 2.4], [26, 128, 1.6]].map(([x, y, r], i) => (
          <path key={i} className="ll-star" style={{ ['--i' as string]: i }} d={sparklePath(x, y, r)} fill="#fff3c4" />
        ))}
      </g>

      {/* the screen */}
      <rect x="100" y="34" width="246" height="146" rx="8" fill="#141018" stroke="#3a3040" strokeWidth="2" />
      <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} fill="url(#ll-screen)" />
      <path d="M210 180 L204 192 H242 L236 180 Z" fill="#141018" />
      {/* low cabinet with records inside */}
      <rect x="112" y="192" width="222" height="40" rx="4" fill="#6a4a3a" />
      <rect x="118" y="198" width="104" height="28" rx="2" fill="#4a3228" />
      {['#c8283e', '#3f6fc2', '#f08ab0', '#3a2a2a', '#1f7a72', '#efe4cf', '#c8283e', '#3f6fc2'].map((c, i) => (
        <rect key={i} x={122 + i * 12} y={201 - (i % 2)} width="10" height={24 + (i % 2)} fill={c} />
      ))}
      <path d="M232 198 H328 V226 H232 Z" fill="#5a3a2e" />
      <circle cx="280" cy="212" r="3" fill="#c99556" />

      {/* side table with the record player */}
      <rect x="12" y="232" width="88" height="8" rx="2" fill="#7a5440" />
      <path d="M20 240 V300 M92 240 V300" stroke="#5a3a2e" strokeWidth="4" />
      <rect x="16" y="208" width="80" height="24" rx="3" fill="#c99556" />
      <rect x="16" y="226" width="80" height="6" fill="#a7763a" />
      <g className="ll-disc">
        <ellipse cx="50" cy="214" rx="26" ry="7" fill="#141018" />
        <ellipse cx="50" cy="214" rx="18" ry="4.6" fill="none" stroke="#3a3040" strokeWidth="0.8" />
        <ellipse cx="50" cy="214" rx="7" ry="2" fill="#e0475b" />
        <path className="ll-shine" d="M34 212 Q44 208 52 209" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.4" fill="none" />
      </g>
      <g className="ll-arm">
        <circle cx="86" cy="212" r="3" fill="#ddd" />
        <path d="M86 212 L74 208" stroke="#ddd" strokeWidth="2" strokeLinecap="round" />
      </g>
      {/* music notes while playing */}
      {playing && (
        <g className="ll-notes" fill="#fff3c4">
          <path d="M60 190 v-12 l8 -2 v10 a3 2.4 0 1 1 -1.6 -2 v-5.6 l-4.8 1.2 v9 a3 2.4 0 1 1 -1.6 -2 Z" />
          <path d="M34 186 v-10 a3 2.4 0 1 0 1.6 2 v-6 l5 -1.2" stroke="#fff3c4" strokeWidth="1.4" fill="none" />
        </g>
      )}

      {/* sofa */}
      <g>
        <rect x="128" y="262" width="210" height="58" rx="18" fill="#7a4a8a" />
        <rect x="118" y="300" width="230" height="52" rx="16" fill="#8a5a9a" />
        <rect x="110" y="290" width="30" height="70" rx="14" fill="#6a3a7a" />
        <rect x="326" y="290" width="30" height="70" rx="14" fill="#6a3a7a" />
        <rect x="150" y="276" width="44" height="34" rx="10" fill="#f4a6c0" transform="rotate(-8 172 293)" />
        <rect x="270" y="276" width="44" height="34" rx="10" fill="#f2c66d" transform="rotate(7 292 293)" />
        <path d="M128 360 V372 M338 360 V372" stroke="#3a2430" strokeWidth="5" strokeLinecap="round" />
        <path d="M200 300 Q230 284 262 300 L262 318 Q230 306 200 318 Z" fill="#b9dba0" opacity="0.85" />
      </g>

      {/* plant corner */}
      <g className="ll-plant">
        <path d="M30 350 Q10 320 20 290 M40 350 Q40 300 58 280 M48 350 Q70 320 76 300" stroke="#3a7a4a" strokeWidth="3" fill="none" />
        <ellipse cx="20" cy="292" rx="10" ry="5" fill="#4a9a5a" transform="rotate(-50 20 292)" />
        <ellipse cx="58" cy="282" rx="11" ry="5" fill="#4a9a5a" transform="rotate(-30 58 282)" />
        <ellipse cx="76" cy="302" rx="10" ry="5" fill="#4a9a5a" transform="rotate(30 76 302)" />
        <ellipse cx="30" cy="316" rx="9" ry="4" fill="#5aaa6a" transform="rotate(-20 30 316)" />
      </g>
      <path d="M22 350 H66 L60 392 H28 Z" fill="#c9784a" />

      {/* dimmer */}
      <rect className="ll-dimmer" width="360" height="400" fill="#05030c" />
      {/* fairy lights */}
      <path d={`M0 10 ${bulbs.map((b) => `L${b.x} ${b.y}`).join(' ')} L360 10`} fill="none" stroke="#1a1420" strokeWidth="1" />
      {bulbs.map((b, i) => (
        <g key={i} className="ll-bulb" style={{ ['--i' as string]: i % 5 }}>
          <circle cx={b.x} cy={b.y + 4} r="7" fill="#ffd98a" opacity="0.18" />
          <circle cx={b.x} cy={b.y + 4} r="2.8" fill={['#ffd98a', '#f4a6c0', '#bfe3ff', '#fff3c4', '#c9a8f4'][i % 5]} />
        </g>
      ))}
    </svg>
  );
}
