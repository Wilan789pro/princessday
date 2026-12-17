import { audio } from '../../audio/AudioEngine';

/**
 * HER BIRTHDAY SONG – played through the site's Web Audio context (the same one
 * every chime and the ambience already use), so if she hears the site, she hears
 * her song. Started inside her tap; follows the sound toggle (the site's output
 * gain). The file is fetched when the cake opens and decoded once.
 * Fallback (no Web Audio, or the file can't be decoded): a plain media element.
 */
export interface Song {
  /** Decode ahead of her tap if the site's audio is already running. */
  warm(): void;
  /** From the top. Call inside her tap, after audio.init(). */
  play(): void;
  /** Fade out over `ms`, then stop. */
  fade(ms: number): void;
  stop(): void;
  /** Which way it is playing (tests, QA). */
  readonly mode: 'webaudio' | 'element' | null;
}

export function createSong(url: string, onEnded: () => void): Song {
  const bytes: Promise<ArrayBuffer | null> =
    typeof fetch === 'function'
      ? fetch(url)
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .catch(() => null)
      : Promise.resolve(null);
  let decoded: Promise<AudioBuffer | null> | null = null;
  let src: AudioBufferSourceNode | null = null;
  let gain: GainNode | null = null;
  let el: HTMLAudioElement | null = null;
  let token = 0;
  let mode: Song['mode'] = null;

  const decode = (ctx: AudioContext) =>
    (decoded ??= bytes
      .then((b) => (b ? new Promise<AudioBuffer>((ok, no) => ctx.decodeAudioData(b.slice(0), ok, no)) : null))
      .catch(() => null));

  const playElement = () => {
    try {
      el ??= new Audio(url);
      el.onended = onEnded;
      el.currentTime = 0;
      el.volume = 1;
      el.muted = false;
      mode = 'element';
      void el.play().catch(() => onEnded());
    } catch {
      onEnded();
    }
  };

  const stop = () => {
    token++;
    try {
      src?.stop();
    } catch {
      /* already stopped */
    }
    src?.disconnect();
    gain?.disconnect();
    src = null;
    gain = null;
    el?.pause();
    mode = null;
  };

  return {
    get mode() {
      return mode;
    },
    warm() {
      const o = audio.output();
      if (o) void decode(o.ctx);
    },
    play() {
      stop();
      const my = token;
      const o = audio.output();
      if (!o) return playElement();
      const { ctx, out } = o;
      if (ctx.state === 'suspended') void ctx.resume();
      const g = ctx.createGain();
      g.connect(out);
      gain = g;
      mode = 'webaudio';
      void decode(ctx).then((buf) => {
        if (my !== token) return; // stopped or restarted meanwhile
        if (!buf) {
          g.disconnect();
          gain = null;
          return playElement();
        }
        const s = ctx.createBufferSource();
        s.buffer = buf;
        s.connect(g);
        s.onended = () => {
          if (src === s) {
            src = null;
            onEnded();
          }
        };
        s.start();
        src = s;
      });
    },
    fade(ms: number) {
      const my = token;
      if (gain && mode === 'webaudio') {
        const ctx = gain.context;
        gain.gain.cancelScheduledValues(ctx.currentTime);
        gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + ms / 1000);
        setTimeout(() => my === token && stop(), ms + 50);
        return;
      }
      if (el && !el.paused) {
        const a = el;
        const t0 = performance.now();
        const step = () => {
          if (my !== token) return;
          const k = (performance.now() - t0) / ms;
          if (k >= 1) return stop();
          try {
            a.volume = Math.max(0, 1 - k);
          } catch {
            /* iOS ignores volume: it simply stops at the end */
          }
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    },
    stop,
  };
}
