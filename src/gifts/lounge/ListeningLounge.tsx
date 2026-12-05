import { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink, Lamp, LampDesk, SkipBack, SkipForward, X } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { loadAvatar } from '../../avatar/config';
import { sparklePath } from '../../avatar/parts';
import { PrincessAvatar } from '../../components/Avatar/PrincessAvatar';
import { TRACKS, embedUrl, watchUrl, type Track } from '../../content/music';
import { loungeCopy as T } from '../../content/lounge';
import type { GiftBodyProps } from '../registry';
import { usePoster } from '../shared/poster';
import '../shared/shared.css';
import './lounge.css';
import { GlowGradient } from '../../components/Glow';

/** Sleeve colours per album – plain colours and shapes, no artwork. */
export const SLEEVES: Record<string, { bg: string; ink: string }> = {
  'Up All Night': { bg: '#c8283e', ink: '#fff3e0' },
  'Take Me Home': { bg: '#3f6fc2', ink: '#fff3e0' },
  Single: { bg: '#f08ab0', ink: '#2a1830' },
  'Midnight Memories': { bg: '#3a2a2a', ink: '#f2c66d' },
  Four: { bg: '#1f7a72', ink: '#fff3e0' },
  'Made in the A.M.': { bg: '#efe4cf', ink: '#3a2a2a' },
};

/** The room is 360 × 560. The screen is tall enough that the YouTube player is ≥ 200 × 200 px even at 360 px wide (YouTube's minimum). */
export const ROOM = { w: 360, h: 560 };
export const SCREEN = { x: 30, y: 166, w: 300, h: 222 };
/** Her painting's frame on the wall (the image area inside it). */
export const POSTER = { x: 26, y: 34, w: 84, h: 108 };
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

/** YouTube player states sent over postMessage (enablejsapi=1). */
const PLAYING = 1;
const ENDED = 0;

/** #3 THE LISTENING LOUNGE – her princess on the sofa, her painting on the wall, records on a shelf; nothing loads until she taps. */
export default function ListeningLounge({ reduced, onMoment }: GiftBodyProps) {
  const [look] = useState(loadAvatar);
  const poster = usePoster();
  const [at, setAt] = useState<number | null>(null);
  const [dim, setDim] = useState(false);
  /** The player's last reported state (null until it reports). */
  const [state, setState] = useState<number | null>(null);
  const [zoom, setZoom] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const current = at === null ? null : TRACKS[at] ?? null;
  const origin = typeof window !== 'undefined' ? window.location.origin : undefined;

  const play = useCallback(
    (i: number) => {
      setAt(i);
      setState(null);
      audio.init();
      audio.tick(0);
      onMoment?.(); // its moment: a song started
    },
    [onMoment],
  );
  const step = useCallback((by: 1 | -1) => play(((at ?? -1) + by + TRACKS.length) % TRACKS.length), [at, play]);

  // Listen to the player: playing → she sways, paused → she sits still, ended → the next song.
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin) || e.source !== frame.current?.contentWindow) return;
      let data: unknown = e.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      const d = data as { event?: string; info?: { playerState?: number } | number };
      const s = d?.event === 'onStateChange' && typeof d.info === 'number' ? d.info : d?.event === 'infoDelivery' && typeof d.info === 'object' ? d.info?.playerState : undefined;
      if (typeof s !== 'number') return;
      setState(s);
      if (s === ENDED) step(1);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [step]);

  const listen = () => {
    // Ask the player to report its state (the documented "listening" handshake of the iframe API).
    try {
      frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*');
    } catch {
      /* the player simply doesn't report: she just sits */
    }
  };

  const playing = !!current && state === PLAYING;

  return (
    <div className={`gx ll ${dim ? 'is-dim' : ''} ${reduced ? 'is-still' : ''}`}>
      <p className="gx__lead serif">{T.lead}</p>
      <div className={`gx__stage ll-stage ${playing ? 'is-playing' : ''}`}>
        <Room look={look} playing={playing} reduced={reduced} poster={poster} label={T.roomLabel(current ? current.title : null, dim, !!poster)} />
        <button
          type="button"
          className="ll-poster-btn"
          style={{ left: pct(POSTER.x - 8, ROOM.w), top: pct(POSTER.y - 8, ROOM.h), width: pct(POSTER.w + 16, ROOM.w), height: pct(POSTER.h + 16, ROOM.h) }}
          onClick={() => setZoom(true)}
          aria-label={poster ? T.posterOpen : `${T.poster}: ${T.posterEmpty}`}
          disabled={!poster}
        />
        <div className="ll-screen" style={{ left: pct(SCREEN.x, ROOM.w), top: pct(SCREEN.y, ROOM.h), width: pct(SCREEN.w, ROOM.w), height: pct(SCREEN.h, ROOM.h) }}>
          {current ? (
            <iframe
              ref={frame}
              key={current.id}
              src={embedUrl(current.id, origin)}
              title={T.player(current.title)}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              onLoad={listen}
            />
          ) : (
            <p className="ll-screen__idle serif">{T.nothing}</p>
          )}
        </div>
      </div>

      {current && (
        <div className="ll-now">
          <p className="ll-now__title serif" aria-live="polite">
            {T.playing(current.title)}
          </p>
          <p className="gx__note">
            {current.album} · {T.kinds[current.kind]}
          </p>
          <a className="ll-yt" href={watchUrl(current.id)} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={15} aria-hidden="true" /> {T.open}
          </a>
          <p className="gx__note ll-yt-note">{T.openNote}</p>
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
          {TRACKS.map((t, i) => (
            <li key={t.id}>
              <button type="button" className="ll-record" aria-pressed={at === i} aria-label={T.play(t.title)} onClick={() => play(i)}>
                <Sleeve track={t} i={i} />
                <span className="ll-record__title">{t.title}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="gx__note">{T.source}</p>
      </section>

      {zoom && poster && <PosterLightbox url={poster} onClose={() => setZoom(false)} />}
    </div>
  );
}

/** Her painting, larger, on a soft dark veil. Escape / tap / the button close it (and only it). */
function PosterLightbox({ url, onClose }: { url: string; onClose: () => void }) {
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    btn.current?.focus({ preventScroll: true });
    // Capture phase on window: runs before the gift frame's Escape, so only the painting closes.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        btn.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      back?.focus({ preventScroll: true });
    };
  }, [onClose]);
  return (
    <div className="ll-lightbox" role="dialog" aria-modal="true" aria-label={T.poster} onClick={onClose}>
      <figure className="ll-lightbox__frame" onClick={(e) => e.stopPropagation()}>
        <img src={url} alt={T.poster} />
      </figure>
      <button ref={btn} type="button" className="ll-lightbox__x" onClick={onClose} aria-label={T.posterClose}>
        <X size={22} />
      </button>
    </div>
  );
}

/** The lounge at night (viewBox 360 × 560): wall, painting, window, screen, sofa with her, record player, plant. */
function Room({ look, playing, reduced, poster, label }: { look: ReturnType<typeof loadAvatar>; playing: boolean; reduced: boolean; poster: string | null; label: string }) {
  const bulbs = Array.from({ length: 15 }, (_, i) => ({ x: 8 + i * 24.5, y: 12 + Math.sin((i / 14) * Math.PI) * 10 }));
  return (
    <svg viewBox={`0 0 ${ROOM.w} ${ROOM.h}`} role="img" aria-label={label}>
      <defs>
        <GlowGradient id="ll-bulb-glow" colour="#ffd98a" strength={0.5} />
        <linearGradient id="ll-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2148" />
          <stop offset="1" stopColor="#3d2c55" />
        </linearGradient>
        <radialGradient id="ll-lamp" cx="0.15" cy="0.78" r="0.55">
          <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.26" />
          <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ll-sconce" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffe2a8" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffe2a8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ll-screen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0c1a36" />
          <stop offset="1" stopColor="#1e2c5a" />
        </linearGradient>
        <linearGradient id="ll-frame" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6d68c" />
          <stop offset="0.5" stopColor="#c99556" />
          <stop offset="1" stopColor="#8a6a2a" />
        </linearGradient>
        <clipPath id="ll-poster-clip">
          <rect x={POSTER.x} y={POSTER.y} width={POSTER.w} height={POSTER.h} />
        </clipPath>
      </defs>
      <rect width={ROOM.w} height={ROOM.h} fill="url(#ll-wall)" />
      <rect width={ROOM.w} height={ROOM.h} fill="url(#ll-lamp)" />
      <path d={`M0 500 H${ROOM.w} V${ROOM.h} H0 Z`} fill="#2a1e30" />
      <ellipse cx="196" cy="538" rx="150" ry="18" fill="#5a3a5a" opacity="0.7" />

      {/* her painting, framed */}
      <g>
        <rect x={POSTER.x - 8} y={POSTER.y - 8} width={POSTER.w + 16} height={POSTER.h + 16} rx="2" fill="url(#ll-frame)" />
        <rect x={POSTER.x - 3} y={POSTER.y - 3} width={POSTER.w + 6} height={POSTER.h + 6} fill="#6a4a2a" />
        {poster ? (
          <image href={poster} x={POSTER.x} y={POSTER.y} width={POSTER.w} height={POSTER.h} preserveAspectRatio="xMidYMid slice" clipPath="url(#ll-poster-clip)" />
        ) : (
          <g>
            <rect x={POSTER.x} y={POSTER.y} width={POSTER.w} height={POSTER.h} fill="#f3ead8" />
            <rect x={POSTER.x + 6} y={POSTER.y + 6} width={POSTER.w - 12} height={POSTER.h - 12} fill="none" stroke="#c9b48a" strokeDasharray="3 3" />
            <text x={POSTER.x + POSTER.w / 2} y={POSTER.y + POSTER.h / 2} textAnchor="middle" fontFamily="'Cormorant Garamond', Georgia, serif" fontStyle="italic" fontSize="8.5" fill="#7a6650">
              <tspan x={POSTER.x + POSTER.w / 2} dy="-4">
                a masterpiece
              </tspan>
              <tspan x={POSTER.x + POSTER.w / 2} dy="11">
                goes here
              </tspan>
            </text>
          </g>
        )}
        <path d={`M${POSTER.x + POSTER.w / 2 - 14} ${POSTER.y - 8} L${POSTER.x + POSTER.w / 2} ${POSTER.y - 22} L${POSTER.x + POSTER.w / 2 + 14} ${POSTER.y - 8}`} stroke="#c99556" strokeWidth="1" fill="none" />
      </g>

      {/* a wall sconce between painting and window */}
      <circle cx="184" cy="92" r="46" fill="url(#ll-sconce)" />
      <path d="M172 104 Q184 80 196 104 Z" fill="#f6d68c" />
      <rect x="181" y="104" width="6" height="12" rx="2" fill="#8a6a2a" />

      {/* window with stars */}
      <g>
        <path d="M258 146 V76 a40 40 0 0 1 80 0 V146 Z" fill="#0a1634" stroke="#c99556" strokeWidth="3" />
        <path d="M298 36 V146 M258 100 H338" stroke="#c99556" strokeWidth="2" />
        <circle cx="318" cy="66" r="8" fill="#fff3c4" />
        <circle cx="321" cy="64" r="7" fill="#0a1634" />
        {[[274, 66, 2.8], [282, 122, 2.2], [322, 126, 2.6], [272, 136, 1.6]].map(([x, y, r], i) => (
          <path key={i} className="ll-star" style={{ ['--i' as string]: i }} d={sparklePath(x, y, r)} fill="#fff3c4" />
        ))}
      </g>

      {/* the screen */}
      <rect x={SCREEN.x - 8} y={SCREEN.y - 8} width={SCREEN.w + 16} height={SCREEN.h + 16} rx="9" fill="#141018" stroke="#3a3040" strokeWidth="2" />
      <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} fill="url(#ll-screen)" />

      {/* sofa back, behind her */}
      <rect x="104" y="430" width="200" height="64" rx="20" fill="#7a4a8a" />
      <rect x="120" y="440" width="40" height="32" rx="10" fill="#f4a6c0" transform="rotate(-8 140 456)" />
      <rect x="250" y="440" width="40" height="32" rx="10" fill="#f2c66d" transform="rotate(7 270 456)" />

      {/* the seat cushion and the arms (she sits on it) */}
      <path d="M100 486 Q204 480 308 486 L308 512 Q204 518 100 512 Z" fill="#8a5a9a" />
      <rect x="92" y="462" width="28" height="64" rx="13" fill="#6a3a7a" />
      <rect x="288" y="462" width="28" height="64" rx="13" fill="#6a3a7a" />
      <path d="M110 524 V536 M298 524 V536" stroke="#3a2430" strokeWidth="5" strokeLinecap="round" />

      {/* her princess on the seat – feet hang over the cushion's edge; they swing and she sways while a song plays */}
      <g transform="translate(157 386)">
        <PrincessAvatar config={look} pose="seated" swaying={playing && !reduced} size={140} />
      </g>

      {/* side table with the record player */}
      <rect x="10" y="452" width="74" height="7" rx="2" fill="#7a5440" />
      <path d="M17 459 V530 M77 459 V530" stroke="#5a3a2e" strokeWidth="4" />
      <rect x="14" y="430" width="66" height="22" rx="3" fill="#c99556" />
      <rect x="14" y="446" width="66" height="6" fill="#a7763a" />
      <g className="ll-disc">
        <ellipse cx="42" cy="436" rx="22" ry="6" fill="#141018" />
        <ellipse cx="42" cy="436" rx="15" ry="4" fill="none" stroke="#3a3040" strokeWidth="0.8" />
        <ellipse cx="42" cy="436" rx="6" ry="1.8" fill="#e0475b" />
        <path className="ll-shine" d="M28 434 Q36 431 44 432" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.2" fill="none" />
      </g>
      <g className="ll-arm">
        <circle cx="72" cy="434" r="2.6" fill="#ddd" />
        <path d="M72 434 L62 430" stroke="#ddd" strokeWidth="1.8" strokeLinecap="round" />
      </g>
      {playing && (
        <g className="ll-notes" fill="#fff3c4">
          <path d="M50 414 v-12 l8 -2 v10 a3 2.4 0 1 1 -1.6 -2 v-5.6 l-4.8 1.2 v9 a3 2.4 0 1 1 -1.6 -2 Z" />
          <path d="M26 410 v-10 a3 2.4 0 1 0 1.6 2 v-6 l5 -1.2" stroke="#fff3c4" strokeWidth="1.4" fill="none" />
        </g>
      )}

      {/* plant corner */}
      <g className="ll-plant">
        <path d="M330 506 Q314 476 320 446 M338 506 Q338 466 352 446 M344 506 Q356 480 358 466" stroke="#3a7a4a" strokeWidth="3" fill="none" />
        <ellipse cx="320" cy="448" rx="9" ry="4.5" fill="#4a9a5a" transform="rotate(-50 320 448)" />
        <ellipse cx="350" cy="448" rx="10" ry="4.5" fill="#4a9a5a" transform="rotate(-30 350 448)" />
        <ellipse cx="356" cy="468" rx="8" ry="4" fill="#4a9a5a" transform="rotate(30 356 468)" />
        <ellipse cx="326" cy="472" rx="8" ry="3.8" fill="#5aaa6a" transform="rotate(-20 326 472)" />
      </g>
      <path d="M322 506 H356 L351 546 H327 Z" fill="#c9784a" />

      {/* dimmer, then the fairy lights over it */}
      <rect className="ll-dimmer" width={ROOM.w} height={ROOM.h} fill="#05030c" />
      <path d={`M0 8 ${bulbs.map((b) => `L${b.x} ${b.y}`).join(' ')} L${ROOM.w} 8`} fill="none" stroke="#1a1420" strokeWidth="1" />
      {bulbs.map((b, i) => (
        <g key={i} className="ll-bulb" style={{ ['--i' as string]: i % 5 }}>
          <circle cx={b.x} cy={b.y + 4} r="8" fill="url(#ll-bulb-glow)" />
          <circle cx={b.x} cy={b.y + 4} r="2.8" fill={['#ffd98a', '#f4a6c0', '#bfe3ff', '#fff3c4', '#c9a8f4'][i % 5]} />
        </g>
      ))}
    </svg>
  );
}
