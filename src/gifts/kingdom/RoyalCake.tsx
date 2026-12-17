import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Music } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { useSound } from '../../audio/SoundContext';
import { RoyalName } from '../../components/RoyalName/RoyalName';
import { cakeCopy as T } from '../../content/kingdom';
import type { GiftBodyProps } from '../registry';
import { sparklePath } from '../../avatar/parts';
import { CakeName, CakeSugar, CakeTopper } from './cakeDecor';
import { createBlowDetector, listenToBreath, type MicSession } from './blow';
import { Balloons, Confetti, Fireworks, SHOW_MS } from './Celebration';
import { cakeStore } from './stores';
import '../shared/shared.css';
import './kingdom.css';

type State = 'unlit' | 'lighting' | 'lit' | 'out';
type MicState = 'idle' | 'asking' | 'calibrating' | 'listening' | 'unavailable' | 'timeout';

/** 25 candles: 4 on the top tier (two each side of the "25" topper), 9 on the middle ledge, 12 on the bottom ledge (front rims). */
export const CANDLES: { x: number; y: number }[] = [
  ...[121, 137, 183, 199].map((x) => ({ x, y: 124 })),
  ...Array.from({ length: 9 }, (_, i) => ({ x: 86 + i * 18.5, y: 176 })),
  ...Array.from({ length: 12 }, (_, i) => ({ x: 50 + i * 20, y: 238 })),
];

/** Her song: public/audio/happy-birthday-princess.mp3 (31 s), loaded only once the cake is opened. */
export const SONG_URL = `${import.meta.env.BASE_URL}audio/happy-birthday-princess.mp3`;
/** All 25 candles light one by one over this long, evenly paced. */
export const LIGHT_MS = 10_000;
/** When candle i (0-based) catches: the middle of its slot, so the last one lights just before 10 s. */
export const candleAt = (i: number) => Math.round((LIGHT_MS / CANDLES.length) * (i + 0.5));
const SONG_FADE_MS = 2000;
/** The background ambience: out over ~0.5 s when her song starts, back over ~2 s once it is over. */
const AMBIENT_OUT_S = 0.5;
const AMBIENT_BACK_S = 2;
/** After the candles are blown: the celebration starts, then the fireworks settle. */
const CELEBRATE_MS = 1100;
const HOLD_MS = 1000;
/** Stop listening after this long without a blow (the hold button is always there too). */
const MIC_TIMEOUT_MS = 30_000;

/** The order in which the flames gust out: from her left to her right, front ledge last. */
const GUST_ORDER = CANDLES.map((c, i) => ({ i, k: c.x + (c.y - 124) * 0.2 }))
  .sort((a, b) => a.k - b.k)
  .reduce<number[]>((acc, { i }, n) => ((acc[i] = n), acc), []);

/**
 * #1 THE ROYAL BIRTHDAY CAKE – her song starts as the 25 candles light one by
 * one; a wish; then she blows into her phone (or holds a button) and the
 * flames gust out, fireworks and balloons fill the sky.
 * The moment of this gift: the candles blown out.
 */
export default function RoyalCake({ reduced, onMoment }: GiftBodyProps) {
  const { enabled, toggle } = useSound();
  /** The sound prompt: asked only if the site is muted when she opens the cake; her answer is respected. */
  const [soundAsk, setSoundAsk] = useState<'ask' | 'yes' | 'no'>(() => (enabled ? 'yes' : 'ask'));
  const [state, setState] = useState<State>('unlit');
  const [lit, setLit] = useState(0);
  const [wish, setWish] = useState(() => cakeStore.load().wish);
  const [progress, setProgress] = useState(0);
  const [puff, setPuff] = useState(0);
  const [celebrate, setCelebrate] = useState(false);
  const [mic, setMic] = useState<MicState>('idle');
  const [breath, setBreath] = useState(0);
  const holdStart = useRef<number | null>(null);
  const raf = useRef(0);
  const fadeRaf = useRef(0);
  const timers = useRef<number[]>([]);
  const song = useRef<HTMLAudioElement | null>(null);
  const session = useRef<MicSession | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const stopMic = useCallback(() => {
    session.current?.stop();
    session.current = null;
  }, []);

  // Preload her song only now that the cake is open; stop everything when it closes.
  useEffect(() => {
    let a: HTMLAudioElement | null = null;
    try {
      a = new Audio();
      a.preload = 'auto';
      a.src = SONG_URL;
      a.addEventListener('ended', () => audio.setAmbient(1, AMBIENT_BACK_S));
      song.current = a;
    } catch {
      /* no audio element (tests): the cake works without its song */
    }
    return () => {
      clearTimers();
      cancelAnimationFrame(raf.current);
      cancelAnimationFrame(fadeRaf.current);
      session.current?.stop();
      if (a) {
        a.pause();
        a.removeAttribute('src');
      }
      song.current = null;
      audio.setAmbient(1, AMBIENT_BACK_S);
    };
  }, []);

  // The mute toggle is respected throughout: her song (a media element, outside the synth) follows it too.
  useEffect(() => {
    if (song.current) song.current.muted = !enabled;
  }, [enabled]);

  /** Her song, started inside her tap (mobile browsers allow it only there). `force`: her tap was her yes. */
  const playSong = (force = false) => {
    if (soundAsk === 'no' || (!enabled && !force)) return;
    let a = song.current;
    // a media element that failed to load (a flaky connection, a stale cache) is replaced, still inside her tap
    if (!a || a.error || a.networkState === 3 /* NETWORK_NO_SOURCE */) {
      try {
        a?.pause();
        a = new Audio(SONG_URL);
        a.preload = 'auto';
        a.addEventListener('ended', () => audio.setAmbient(1, AMBIENT_BACK_S));
        song.current = a;
      } catch {
        return;
      }
    }
    cancelAnimationFrame(fadeRaf.current);
    try {
      a.currentTime = 0;
      a.volume = 1;
    } catch {
      /* not loaded yet: play() starts from the top anyway */
    }
    a.muted = false;
    audio.setAmbient(0, AMBIENT_OUT_S);
    const el = a;
    void el.play().catch(() => {
      // one retry from the top with a fresh load, then the ambience comes back
      try {
        el.load();
        void el.play().catch(() => audio.setAmbient(1, AMBIENT_BACK_S));
      } catch {
        audio.setAmbient(1, AMBIENT_BACK_S);
      }
    });
  };

  /** The song fades out over ~2 s (iOS ignores volume: there it stops at the end of the fade). */
  const fadeSong = () => {
    const a = song.current;
    if (!a || a.paused) return;
    const v0 = a.volume;
    const t0 = performance.now();
    const step = () => {
      const k = (performance.now() - t0) / SONG_FADE_MS;
      if (k >= 1) {
        a.pause();
        try {
          a.volume = 1;
        } catch {
          /* ignore */
        }
        return;
      }
      try {
        a.volume = Math.max(0, v0 * (1 - k));
      } catch {
        /* ignore */
      }
      fadeRaf.current = requestAnimationFrame(step);
    };
    fadeRaf.current = requestAnimationFrame(step);
  };

  const saveWish = (w: string) => {
    setWish(w);
    cakeStore.save({ wish: w });
  };

  const light = () => {
    audio.init();
    clearTimers();
    stopMic();
    setMic('idle');
    setCelebrate(false);
    setLit(0);
    setState('lighting');
    // the site is muted and she has not answered the sound question: lighting the candles is her yes
    const unasked = !enabled && soundAsk === 'ask';
    if (unasked) soundOn();
    playSong(unasked);
    CANDLES.forEach((_, i) =>
      later(() => {
        setLit(i + 1);
        if (i % 5 === 4) audio.chime(Math.min(6, Math.floor(i / 5)));
      }, candleAt(i)),
    );
    later(() => setState('lit'), LIGHT_MS + 150);
  };

  const blowOut = () => {
    if (stateRef.current !== 'lit') return;
    stopMic();
    cancelAnimationFrame(raf.current);
    holdStart.current = null;
    setProgress(0);
    setBreath(0);
    setMic('idle');
    setState('out');
    setPuff((n) => n + 1);
    audio.init();
    audio.chime(6);
    fadeSong();
    onMoment?.();
    const celebrateAt = reduced ? 150 : CELEBRATE_MS;
    later(() => setCelebrate(true), celebrateAt);
    // the ambience comes back gently only once the fireworks have settled
    later(() => audio.setAmbient(1, AMBIENT_BACK_S), Math.max(SONG_FADE_MS, celebrateAt + SHOW_MS));
  };

  /** "🎤 Blow into your phone": the microphone opens only now, only to listen for her breath. */
  const listen = async () => {
    if (mic === 'asking' || mic === 'calibrating' || mic === 'listening') return;
    setMic('asking');
    const det = createBlowDetector();
    let shown = 0;
    try {
      session.current = await listenToBreath((level, t) => {
        const phase = det.push(level, t);
        if (phase === 'blown') {
          blowOut();
          return true;
        }
        const p = Math.round(det.progress * 10) / 10;
        if (p !== shown) {
          shown = p;
          setBreath(p);
        }
        setMic((m) => (m === phase ? m : phase));
        return false;
      });
      later(() => {
        if (session.current && stateRef.current === 'lit') {
          stopMic();
          setBreath(0);
          setMic('timeout');
        }
      }, MIC_TIMEOUT_MS);
    } catch {
      setMic('unavailable');
    }
  };

  const tick = () => {
    if (holdStart.current === null) return;
    const p = Math.min(1, (performance.now() - holdStart.current) / HOLD_MS);
    setProgress(p);
    if (p >= 1) blowOut();
    else raf.current = requestAnimationFrame(tick);
  };

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (state !== 'lit') return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    holdStart.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  };

  const up = () => {
    cancelAnimationFrame(raf.current);
    // held long enough, even if no frame ran since (a busy phone): that was a full breath
    const held = holdStart.current !== null && performance.now() - holdStart.current >= HOLD_MS;
    holdStart.current = null;
    setProgress(0);
    if (held && state === 'lit') blowOut();
  };

  // Keyboard: Enter / Space blow at once (holding a key is not a fair ask).
  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === 'Enter' || e.key === ' ') && state === 'lit') {
      e.preventDefault();
      blowOut();
    }
  };

  const soundOn = () => {
    setSoundAsk('yes');
    if (!enabled) toggle();
  };

  const listening = mic === 'calibrating' || mic === 'listening' || mic === 'asking';
  const shownState = state === 'lighting' ? 'lit' : state;

  return (
    <div className="gx ck-wrap">
      <p className="gx__lead serif">{state === 'lit' ? T.wishLead : T.lead}</p>

      {soundAsk === 'ask' && !enabled && state === 'unlit' && (
        <div className="ck-sound" role="group" aria-label={T.soundAsk}>
          <p className="ck-sound__q">
            <Music size={16} aria-hidden="true" /> {T.soundAsk}
          </p>
          <div className="gx__actions">
            <button type="button" className="btn btn--gold btn--small" onClick={soundOn}>
              {T.soundYes}
            </button>
            <button type="button" className="btn btn--ghost btn--small" onClick={() => setSoundAsk('no')}>
              {T.soundNo}
            </button>
          </div>
        </div>
      )}

      <div
        className={`gx__stage ck ck--${shownState} ${state === 'lighting' ? 'is-lighting' : ''} ${reduced ? 'is-still' : ''}`}
        style={{ ['--breath' as string]: breath } as CSSProperties}
        role="img"
        aria-label={T.stageLabel(state === 'lighting' ? 'lighting' : state, lit)}
      >
        <CakeArt state={state} lit={lit} puff={puff} reduced={reduced} />
        {celebrate && (reduced ? <Confetti /> : <Fireworks />)}
        {celebrate && <Balloons reduced={reduced} />}
      </div>

      {state === 'unlit' && (
        <div className="gx__actions">
          <button type="button" className="btn btn--gold" onClick={light}>
            {T.light}
          </button>
        </div>
      )}

      {state === 'lighting' && (
        <p className="gx__note" aria-live="polite">
          {T.lighting}
        </p>
      )}

      {state === 'lit' && (
        <>
          <div className="gx__field">
            <label htmlFor="ck-wish">{T.wishLabel}</label>
            <input id="ck-wish" className="gx__input" maxLength={120} value={wish} placeholder={T.wishPlaceholder} onChange={(e) => saveWish(e.target.value)} autoComplete="off" />
          </div>
          <p className="ck-blow-title serif">{T.blowTitle}</p>
          <div className="gx__actions ck-blow">
            <button type="button" className={`btn btn--gold ck-mic ${listening ? 'is-listening' : ''}`} onClick={listen} disabled={listening} aria-describedby="ck-mic-note">
              {listening ? T.micListening : T.mic}
            </button>
            <button
              type="button"
              className="btn btn--ghost ck-hold"
              style={{ ['--p' as string]: progress } as CSSProperties}
              onPointerDown={down}
              onPointerUp={up}
              onPointerCancel={up}
              onKeyDown={key}
              onContextMenu={(e) => e.preventDefault()}
              aria-describedby="ck-hold-hint"
            >
              <span className="ck-hold__fill" aria-hidden="true" />
              <span className="ck-hold__label">{progress > 0 ? T.holding : T.hold}</span>
            </button>
          </div>
          <p className="gx__note" id="ck-mic-note" aria-live="polite">
            {mic === 'unavailable' ? T.micUnavailable : mic === 'timeout' ? T.micTimeout : mic === 'calibrating' || mic === 'asking' ? T.micCalibrating : mic === 'listening' ? T.micNow : T.micPrivacy}
          </p>
          <p className="gx__note ck-hold-hint" id="ck-hold-hint">
            {T.holdHint}
          </p>
        </>
      )}

      {state === 'out' && (
        <>
          {celebrate && (
            <h3 className="ck-happy serif" aria-live="polite">
              {T.happy} <RoyalName className="ck-happy__name" />
            </h3>
          )}
          <p className="ck__blown serif" aria-live="polite">
            {T.blown}
          </p>
          <div className="gx__actions">
            <button type="button" className="btn btn--ghost" onClick={light}>
              {T.relight}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  return { x: 160 + Math.cos(a) * (110 + (i % 3) * 18), y: 170 + Math.sin(a) * (80 + (i % 2) * 20), r: 4 + (i % 3) * 2, d: (i % 5) * 0.07 };
});

export function CakeArt({ state, lit, puff, reduced }: { state: State; lit: number; puff: number; reduced: boolean }) {
  return (
    <svg viewBox="0 58 320 272" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="ck-cream" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6ec" />
          <stop offset="1" stopColor="#f1dccb" />
        </linearGradient>
        <linearGradient id="ck-rose" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f8c9d8" />
          <stop offset="1" stopColor="#e7a3bb" />
        </linearGradient>
        <radialGradient id="ck-halo" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd89a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffd89a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* warm glow, growing with every candle */}
      <ellipse className="ck__halo" cx="160" cy="170" rx="160" ry="140" fill="url(#ck-halo)" style={{ opacity: state === 'out' ? 0 : lit / CANDLES.length }} />

      {/* cake stand */}
      <ellipse cx="160" cy="304" rx="140" ry="14" fill="#c9a24e" />
      <ellipse cx="160" cy="300" rx="136" ry="12" fill="#f2c66d" />
      <path d="M140 312 L132 326 L188 326 L180 312 Z" fill="#b8892f" />

      {/* bottom tier */}
      <path d="M40 236 L40 292 Q160 312 280 292 L280 236 Z" fill="url(#ck-rose)" />
      <ellipse cx="160" cy="236" rx="120" ry="14" fill="#fbd9e4" />
      <path d="M40 290 Q160 310 280 290" fill="none" stroke="#f2c66d" strokeWidth="4" />
      {/* ❤️💎 Princess Prism 💎❤️™ piped across the front */}
      <CakeName />

      {/* middle tier */}
      <path d="M76 176 L76 228 Q160 244 244 228 L244 176 Z" fill="url(#ck-cream)" />
      <ellipse cx="160" cy="176" rx="84" ry="11" fill="#fffaf3" />
      <path d="M76 200 Q90 210 104 200 Q118 210 132 200 Q146 210 160 200 Q174 210 188 200 Q202 210 216 200 Q230 210 244 200" fill="none" stroke="#f4a6c0" strokeWidth="4" strokeLinecap="round" />
      <path d="M76 228 Q160 244 244 228" fill="none" stroke="#f2c66d" strokeWidth="3.5" />

      {/* top tier */}
      <path d="M112 126 L112 168 Q160 180 208 168 L208 126 Z" fill="url(#ck-rose)" />
      <ellipse cx="160" cy="126" rx="48" ry="8" fill="#fbd9e4" />
      <path d="M112 150 Q124 158 136 150 Q148 158 160 150 Q172 158 184 150 Q196 158 208 150" fill="none" stroke="#fff6ec" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M112 168 Q160 180 208 168" fill="none" stroke="#f2c66d" strokeWidth="3" />

      <CakeSugar />
      <CakeTopper reduced={reduced} />

      {/* candles */}
      {CANDLES.map((c, i) => {
        const on = state !== 'out' && i < lit;
        return (
          <g key={i} style={{ ['--i' as string]: i, ['--g' as string]: GUST_ORDER[i] } as CSSProperties}>
            <rect x={c.x - 2.6} y={c.y - 22} width="5.2" height="22" rx="1.6" fill={i % 3 === 0 ? '#a8dfff' : i % 3 === 1 ? '#fff6ec' : '#f4a6c0'} />
            <path d={`M${c.x - 2.6} ${c.y - 16} L${c.x + 2.6} ${c.y - 19} M${c.x - 2.6} ${c.y - 8} L${c.x + 2.6} ${c.y - 11}`} stroke="#f2c66d" strokeWidth="1.2" />
            <path d={`M${c.x} ${c.y - 22} L${c.x} ${c.y - 25}`} stroke="#3b2a1e" strokeWidth="1" />
            <g className={`ck-flame ${on ? 'is-on' : ''}`}>
              <g className="ck-lean">
                <g className={reduced ? undefined : 'ck-flicker'}>
                  <path d={`M${c.x} ${c.y - 37} Q${c.x + 5.5} ${c.y - 29} ${c.x} ${c.y - 24} Q${c.x - 5.5} ${c.y - 29} ${c.x} ${c.y - 37} Z`} fill="#ffb347" />
                  <path d={`M${c.x} ${c.y - 33} Q${c.x + 2.6} ${c.y - 28} ${c.x} ${c.y - 25.5} Q${c.x - 2.6} ${c.y - 28} ${c.x} ${c.y - 33} Z`} fill="#fff4c2" />
                </g>
              </g>
              {/* a tiny bloom as each candle catches */}
              {on && !reduced && <circle className="ck-bloom" cx={c.x} cy={c.y - 30} r="9" fill="#fff3c4" />}
            </g>
            {state === 'out' && !reduced && (
              <path key={`s${puff}`} className="ck-smoke" d={`M${c.x} ${c.y - 26} q-3 -6 0 -12 q3 -6 0 -12`} fill="none" stroke="#e9f2fc" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
            )}
          </g>
        );
      })}

      {/* a puff of sparkles when she blows */}
      {state === 'out' &&
        SPARKS.map((s, i) => (
          <path key={`${puff}-${i}`} className={reduced ? undefined : 'ck-spark'} d={sparklePath(s.x, s.y, s.r)} fill="#f2c66d" style={{ animationDelay: `${0.6 + s.d}s` }} opacity={reduced ? 0.9 : undefined} />
        ))}
    </svg>
  );
}
