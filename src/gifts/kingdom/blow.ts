/**
 * Blowing out the candles with the microphone – the pure part.
 *
 * The microphone is only opened after she taps "🎤 Blow into your phone"; the
 * signal goes into an AnalyserNode and nowhere else (never recorded, never
 * stored, never sent). Each animation frame we take the RMS level of one
 * buffer and push it here:
 *
 * 1. Calibration (CALIBRATE_MS): the room's own noise is measured.
 * 2. Listening: a level above max(MIN_THRESHOLD, ambient × FACTOR + MARGIN),
 *    held for HOLD_MS (short dips under GAP_MS forgiven – a breath flutters),
 *    counts as a blow.
 */

export const CALIBRATE_MS = 600;
export const HOLD_MS = 400;
export const GAP_MS = 120;
export const MIN_THRESHOLD = 0.06;
export const FACTOR = 3;
export const MARGIN = 0.02;

/** Root-mean-square level of one time-domain buffer (−1 … 1 samples). */
export function rms(buf: ArrayLike<number>): number {
  if (!buf.length) return 0;
  let sum = 0;
  for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
  return Math.sqrt(sum / buf.length);
}

export type BlowPhase = 'calibrating' | 'listening' | 'blown';

export interface BlowDetector {
  /** Feed one level at time `t` (ms, any monotonic clock). */
  push(level: number, t: number): BlowPhase;
  readonly phase: BlowPhase;
  /** The level that counts as a breath (NaN while calibrating). */
  readonly threshold: number;
  /** 0 … 1: how far the current breath is towards a blow (for the flames to lean). */
  readonly progress: number;
}

export interface BlowOptions {
  calibrateMs?: number;
  holdMs?: number;
  gapMs?: number;
  minThreshold?: number;
  factor?: number;
  margin?: number;
}

export function createBlowDetector(o: BlowOptions = {}): BlowDetector {
  const calibrateMs = o.calibrateMs ?? CALIBRATE_MS;
  const holdMs = o.holdMs ?? HOLD_MS;
  const gapMs = o.gapMs ?? GAP_MS;
  const minThreshold = o.minThreshold ?? MIN_THRESHOLD;
  const factor = o.factor ?? FACTOR;
  const margin = o.margin ?? MARGIN;

  let start: number | null = null;
  const ambient: number[] = [];
  let threshold = Number.NaN;
  let phase: BlowPhase = 'calibrating';
  let since: number | null = null;
  let lastAbove = -Infinity;
  let progress = 0;

  return {
    get phase() {
      return phase;
    },
    get threshold() {
      return threshold;
    },
    get progress() {
      return progress;
    },
    push(level, t) {
      if (phase === 'blown') return phase;
      const v = Number.isFinite(level) ? Math.max(0, level) : 0;
      if (start === null) start = t;
      if (phase === 'calibrating') {
        ambient.push(v);
        if (t - start >= calibrateMs) {
          // the median: one cough or knock during calibration does not raise the bar much
          const sorted = [...ambient].sort((a, b) => a - b);
          const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
          threshold = Math.max(minThreshold, median * factor + margin);
          phase = 'listening';
        }
        return phase;
      }
      if (v >= threshold) {
        if (since === null) since = t;
        lastAbove = t;
      } else if (t - lastAbove > gapMs) {
        since = null;
      }
      progress = since === null ? 0 : Math.min(1, (t - since) / holdMs);
      if (since !== null && t - since >= holdMs) phase = 'blown';
      return phase;
    },
  };
}

/** Everything needed to stop listening: the stream's tracks and the context. */
export interface MicSession {
  stop(): void;
}

/**
 * Opens the microphone (call from the tap) and calls `onLevel` every frame
 * until stopped. Throws if the microphone is unavailable or refused.
 */
export async function listenToBreath(onLevel: (level: number, t: number) => boolean | void): Promise<MicSession> {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC || !navigator.mediaDevices?.getUserMedia) throw new Error('no microphone');
  // Created inside the tap, before any await, so iOS lets it start.
  const ctx = new AC();
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch (e) {
    void ctx.close();
    throw e;
  }
  if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  source.connect(analyser); // never to ctx.destination: nothing is played back or kept
  const buf = new Float32Array(analyser.fftSize);
  let raf = 0;
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    stream.getTracks().forEach((t) => t.stop());
    source.disconnect();
    void ctx.close().catch(() => {});
  };
  const frame = () => {
    if (stopped) return;
    analyser.getFloatTimeDomainData(buf);
    if (onLevel(rms(buf), performance.now()) === true) {
      stop();
      return;
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return { stop };
}
