import { useEffect, useRef, useState, type ReactElement } from 'react';
import { ArrowDown, ArrowUp, Check, Play, X } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { sparklePath } from '../../avatar/parts';
import { TRACKS, trackById } from '../../content/music';
import { mixtapeCopy as T } from '../../content/starlight';
import type { GiftBodyProps } from '../registry';
import { ExportImageButton } from '../shared/ExportImageButton';
import { SavedToast } from '../shared/SavedToast';
import { SwatchRow } from '../shared/SwatchRow';
import { FONTS, drawSvg, finish, newCanvas, smallCaps, svgMarkup } from '../shared/canvas';
import { SHELLS, STICKERS_MAX, TAPE_MAX, TAPE_NAME_MAX, TAPE_STICKERS, cleanTapeName, mixtapeStore, moveTrack, queueForLounge, toggleSticker, toggleTrack, type Mixtape, type ShellId, type TapeStickerId } from './mixtape';
import '../shared/shared.css';
import './starlight.css';

export const SHELL_HEX: Record<ShellId, { body: string; edge: string; ink: string }> = {
  midnight: { body: '#1e2340', edge: '#0e1228', ink: '#e9f2fc' },
  pearl: { body: '#efe9df', edge: '#c9bfae', ink: '#3a2a2a' },
  rose: { body: '#f4a6c0', edge: '#c76a8a', ink: '#3a1828' },
  mint: { body: '#9fe3c0', edge: '#5aae80', ink: '#1a3a2a' },
  lilac: { body: '#c9a8f4', edge: '#8b6fc4', ink: '#2a1840' },
  clear: { body: 'rgba(220, 235, 255, 0.35)', edge: '#9fb6d6', ink: '#e9f2fc' },
};

/** Small stickers (centred on 0,0, about 20 units). */
export function TapeSticker({ id }: { id: TapeStickerId }): ReactElement {
  const s = { stroke: '#fff', strokeWidth: 1.4, strokeLinejoin: 'round' as const };
  switch (id) {
    case 'heart':
      return <path d="M0 8 C-12 0 -9 -10 -2.6 -7 Q-1 -6 0 -3.4 Q1 -6 2.6 -7 C9 -10 12 0 0 8 Z" fill="#e0475b" {...s} />;
    case 'star':
      return <path d="M0 -10 L2.9 -3.2 L10 -3 L4.4 1.4 L6.4 8.6 L0 4.6 L-6.4 8.6 L-4.4 1.4 L-10 -3 L-2.9 -3.2 Z" fill="#f2c66d" {...s} />;
    case 'moon':
      return <path d="M3 -10 A10 10 0 1 0 10 4 A8 8 0 1 1 3 -10 Z" fill="#fff3c4" {...s} />;
    case 'crown':
      return <path d="M-9 6 L-10 -6 L-4.6 -1 L0 -9 L4.6 -1 L10 -6 L9 6 Z" fill="#e1b04f" {...s} />;
    case 'flower':
      return (
        <g {...s}>
          {Array.from({ length: 5 }, (_, i) => {
            const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
            return <circle key={i} cx={(Math.cos(a) * 5).toFixed(1)} cy={(Math.sin(a) * 5).toFixed(1)} r="4" fill="#f9c6d8" />;
          })}
          <circle r="2.8" fill="#ffd34a" />
        </g>
      );
    case 'bolt':
      return <path d="M2 -11 L-7 2 H-1 L-3 11 L7 -2 H1 Z" fill="#ffd34a" {...s} />;
    case 'note':
      return <path d="M-4 7 a3.6 3 0 1 1 1.6 -2.6 V-8 L7 -10 V4 a3.6 3 0 1 1 -1.6 -2.6 V-5 L-2.4 -3.6 V7 Z" fill="#8fc8ff" {...s} />;
    case 'sparkle':
      return <path d={sparklePath(0, 0, 10)} fill="#c9a8f4" {...s} />;
  }
}

const SLOTS: [number, number, number][] = [
  [42, 52, -12],
  [258, 52, 10],
  [42, 94, 8],
  [258, 94, -8],
];

const labelLine = (tape: Mixtape) => {
  const first = tape.tracks.length ? trackById(tape.tracks[0])?.title ?? '' : '';
  const line = T.labelLine(tape.tracks.length, first);
  return line.length > 46 ? line.slice(0, 45).trimEnd() + '…' : line;
};

/** A cassette (viewBox 0 0 300 190); the name sits on the label. */
export function Cassette({ tape, label, spinning = false, nameAsText = true }: { tape: Mixtape; label?: string; spinning?: boolean; nameAsText?: boolean }) {
  const c = SHELL_HEX[tape.shell];
  const name = tape.name.trim() || T.untitled;
  const size = Math.max(11, Math.min(20, 300 / Math.max(10, name.length)));
  return (
    <svg viewBox="0 0 300 190" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false" className={spinning ? 'mx-tape is-spinning' : 'mx-tape'}>
      <rect x="4" y="4" width="292" height="182" rx="14" fill={c.body} stroke={c.edge} strokeWidth="3" />
      {tape.shell === 'clear' && <rect x="10" y="10" width="280" height="170" rx="10" fill="none" stroke="#fff" strokeOpacity="0.4" />}
      {[[16, 16], [284, 16], [16, 174], [284, 174]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="3.4" fill={c.edge} />
      ))}
      {/* label */}
      <rect x="24" y="18" width="252" height="92" rx="6" fill="#fbf3e2" />
      <rect x="24" y="18" width="252" height="14" rx="6" fill="#f08ab0" />
      <rect x="24" y="26" width="252" height="6" fill="#f08ab0" />
      <path d="M40 74 H260 M40 96 H260" stroke="#c9b48a" strokeWidth="1" />
      {nameAsText && (
        <text className="mx-name" x="150" y="64" textAnchor="middle" fontFamily={FONTS.serif} fontStyle="italic" fontWeight="600" fontSize={size.toFixed(1)} fill="#3a2a2a">
          {name}
        </text>
      )}
      {nameAsText && (
        <text className="mx-name" x="150" y="91" textAnchor="middle" fontFamily={FONTS.serif} fontStyle="italic" fontSize="9" fill="#7a6650">
          {labelLine(tape)}
        </text>
      )}
      <text x="40" y="28.5" fontFamily={FONTS.mono} fontSize="7" letterSpacing="1.5" fill="#fff">
        {T.sideA.toUpperCase()}
      </text>
      <text x="260" y="28.5" textAnchor="end" fontFamily={FONTS.mono} fontSize="7" letterSpacing="1.5" fill="#fff">
        C-{tape.tracks.length * 4 || 60}
      </text>
      {/* the window and the reels */}
      <rect x="70" y="112" width="160" height="42" rx="20" fill="#141018" opacity={tape.shell === 'clear' ? 0.55 : 0.9} />
      <rect x="128" y="120" width="44" height="26" rx="3" fill="#5a3a2e" opacity="0.8" />
      {[100, 200].map((x) => (
        <g key={x}>
          <circle cx={x} cy="133" r="17" fill="#3a2a2a" />
          <g className="mx-reel" style={{ transformOrigin: `${x}px 133px` }}>
            <circle cx={x} cy="133" r="8" fill="#fbf3e2" />
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <rect key={a} x={x - 1.4} y={124} width="2.8" height="4" fill="#3a2a2a" transform={`rotate(${a} ${x} 133)`} />
            ))}
          </g>
        </g>
      ))}
      <path d="M82 186 L96 160 H204 L218 186" fill={c.edge} opacity="0.6" />
      {[120, 180].map((x) => (
        <circle key={x} cx={x} cy="174" r="4" fill="#141018" opacity="0.7" />
      ))}
      {/* stickers */}
      {tape.stickers.map((s, i) => (
        <g key={s} transform={`translate(${SLOTS[i][0]} ${SLOTS[i][1]}) rotate(${SLOTS[i][2]}) scale(1.1)`}>
          <TapeSticker id={s} />
        </g>
      ))}
    </svg>
  );
}

type Tab = 'songs' | 'order' | 'look';

/** #22 THE MIDNIGHT MIXTAPE – up to twelve songs, in her order, on a cassette she names and decorates. */
export default function MidnightMixtape({ reduced, onOpenGift }: GiftBodyProps) {
  const [tape, setTape] = useState<Mixtape>(() => mixtapeStore.load());
  const [tab, setTab] = useState<Tab>('songs');
  const [toast, setToast] = useState(0);
  const first = useRef(true);
  const tapeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = setTimeout(() => {
      mixtapeStore.save(tape);
      setToast((n) => n + 1);
    }, 400);
    return () => clearTimeout(id);
  }, [tape]);

  const name = tape.name.trim() || T.untitled;
  const full = tape.tracks.length >= TAPE_MAX;

  const playIt = () => {
    mixtapeStore.save(tape);
    queueForLounge({ name, tracks: tape.tracks });
    audio.init();
    audio.chime(4);
    onOpenGift('listening-lounge');
  };

  const render = async (): Promise<Blob> => {
    const svg = tapeRef.current?.querySelector('svg');
    if (!svg) throw new Error('No cassette');
    const W = 1080;
    const H = 1500;
    const { canvas, ctx } = await newCanvas(W, H);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#15123a');
    bg.addColorStop(1, '#2a1e4a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    smallCaps(ctx, 'The Midnight Mixtape', W / 2, 110, 26, 'rgba(255,243,196,0.75)');
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.querySelectorAll('.mx-name').forEach((n) => n.remove());
    await drawSvg(ctx, svgMarkup(clone, 900, 570), 90, 150, 900, 570);
    // the name on the label, with the site's font
    ctx.fillStyle = '#3a2a2a';
    ctx.textAlign = 'center';
    ctx.font = `italic 600 ${Math.max(38, Math.min(60, 900 / Math.max(10, name.length)))}px ${FONTS.serif}`;
    ctx.fillText(name, W / 2, 150 + (64 / 190) * 570, 720);
    ctx.fillStyle = '#7a6650';
    ctx.font = `italic 400 27px ${FONTS.serif}`;
    ctx.fillText(labelLine(tape), W / 2, 150 + (91 / 190) * 570, 640);
    ctx.font = `500 34px ${FONTS.serif}`;
    ctx.fillStyle = '#fbf3e2';
    let y = 800;
    tape.tracks.forEach((id, i) => {
      const t = trackById(id);
      if (!t) return;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f2c66d';
      ctx.font = `500 28px ${FONTS.mono}`;
      ctx.fillText(String(i + 1).padStart(2, '0'), 170, y);
      ctx.fillStyle = '#fbf3e2';
      ctx.font = `500 38px ${FONTS.serif}`;
      ctx.fillText(t.title, 240, y, 700);
      y += 52;
    });
    smallCaps(ctx, 'One Direction · made with love', W / 2, H - 70, 20, 'rgba(255,243,196,0.55)');
    return finish(canvas);
  };

  return (
    <div className={`gx mx ${reduced ? 'is-still' : ''}`}>
      <p className="gx__lead serif">{T.lead}</p>
      <div ref={tapeRef} className="gx__stage mx-stage">
        <Cassette tape={tape} label={T.tapeLabel(name, tape.tracks.length)} spinning={!reduced} />
      </div>
      <SavedToast signal={toast} text={T.saved} />

      <div className="gx__tabs" role="tablist" aria-label={T.tabs.songs}>
        {(['songs', 'order', 'look'] as const).map((k) => (
          <button key={k} type="button" role="tab" id={`mx-tab-${k}`} aria-controls="mx-panel" aria-selected={tab === k} className="gx__tab" onClick={() => setTab(k)}>
            {T.tabs[k]}
            {k !== 'look' && ` · ${tape.tracks.length}`}
          </button>
        ))}
      </div>

      <div id="mx-panel" role="tabpanel" aria-labelledby={`mx-tab-${tab}`} className="mx-panel">
        {tab === 'songs' && (
          <>
            <p className="gx__note">{T.songsNote(tape.tracks.length, TAPE_MAX)}</p>
            <ul className="mx-songs" role="list">
              {TRACKS.map((t) => {
                const on = tape.tracks.includes(t.id);
                return (
                  <li key={t.id}>
                    <button type="button" className={`mx-song ${on ? 'is-on' : ''}`} aria-pressed={on} disabled={!on && full} onClick={() => setTape((x) => toggleTrack(x, t.id))}>
                      <span className="mx-song__tick" aria-hidden="true">
                        {on ? <Check size={14} /> : null}
                      </span>
                      <span className="mx-song__title">{t.title}</span>
                      <span className="mx-song__album">{t.album}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {tab === 'order' &&
          (tape.tracks.length === 0 ? (
            <p className="gx__note">{T.orderEmpty}</p>
          ) : (
            <ol className="mx-order">
              {tape.tracks.map((id, i) => {
                const t = trackById(id)!;
                return (
                  <li key={id} className="mx-order__row">
                    <span className="mx-order__n mono">{String(i + 1).padStart(2, '0')}</span>
                    <span className="mx-order__title">{t.title}</span>
                    <button type="button" className="mx-icon" aria-label={T.up(t.title)} aria-disabled={i === 0} onClick={() => setTape((x) => moveTrack(x, id, -1))}>
                      <ArrowUp size={16} aria-hidden="true" />
                    </button>
                    <button type="button" className="mx-icon" aria-label={T.down(t.title)} aria-disabled={i === tape.tracks.length - 1} onClick={() => setTape((x) => moveTrack(x, id, 1))}>
                      <ArrowDown size={16} aria-hidden="true" />
                    </button>
                    <button type="button" className="mx-icon" aria-label={T.remove(t.title)} onClick={() => setTape((x) => toggleTrack(x, id))}>
                      <X size={16} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ol>
          ))}
        {tab === 'look' && (
          <>
            <div className="gx__field">
              <label htmlFor="mx-name">{T.nameLabel}</label>
              <input id="mx-name" className="gx__input" type="text" value={tape.name} maxLength={TAPE_NAME_MAX} placeholder={T.namePlaceholder} autoComplete="off" enterKeyHint="done" onChange={(e) => setTape((x) => ({ ...x, name: cleanTapeName(e.target.value) }))} />
            </div>
            <SwatchRow
              id="mx-shell"
              label={T.shellLabel}
              options={SHELLS.map((s) => ({
                key: s,
                name: `${T.shells[s]} cassette`,
                caption: T.shells[s],
                selected: tape.shell === s,
                thumb: (
                  <svg viewBox="0 0 40 26" aria-hidden="true" focusable="false">
                    <rect x="1" y="1" width="38" height="24" rx="4" fill={SHELL_HEX[s].body} stroke={SHELL_HEX[s].edge} strokeWidth="1.4" />
                    <rect x="6" y="4" width="28" height="9" rx="1.5" fill="#fbf3e2" />
                    <circle cx="14" cy="18" r="3" fill="#3a2a2a" />
                    <circle cx="26" cy="18" r="3" fill="#3a2a2a" />
                  </svg>
                ),
              }))}
              onPick={(k) => setTape((x) => ({ ...x, shell: k as ShellId }))}
            />
            <SwatchRow
              id="mx-stickers"
              label={T.stickersLabel}
              note={T.stickersNote(tape.stickers.length, STICKERS_MAX)}
              options={TAPE_STICKERS.map((s) => ({
                key: s,
                name: `${T.stickers[s]} sticker`,
                caption: T.stickers[s],
                selected: tape.stickers.includes(s),
                disabled: !tape.stickers.includes(s) && tape.stickers.length >= STICKERS_MAX,
                thumb: (
                  <svg viewBox="-14 -14 28 28" aria-hidden="true" focusable="false">
                    <TapeSticker id={s} />
                  </svg>
                ),
              }))}
              onPick={(k) => setTape((x) => toggleSticker(x, k as TapeStickerId))}
            />
          </>
        )}
      </div>

      <div className="gx__actions">
        <button type="button" className="btn btn--gold" onClick={playIt} disabled={!tape.tracks.length}>
          <Play size={18} aria-hidden="true" /> {T.play}
        </button>
        <ExportImageButton label={T.save} filename={T.filename} title={name} render={render} />
      </div>
    </div>
  );
}
