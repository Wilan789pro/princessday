import { useEffect, useId, useRef, useState, type ReactElement } from 'react';
import { Check } from 'lucide-react';
import { portraitCopy as T } from '../../content/kingdom';
import { ROYAL_NAME } from '../../content/royal';
import type { AvatarConfig } from '../../avatar/config';
import { sparklePath } from '../../avatar/parts';
import { PrincessAvatar } from '../../components/Avatar/PrincessAvatar';
import { SwatchRow } from '../shared/SwatchRow';
import { ExportImageButton } from '../shared/ExportImageButton';
import { FONTS, drawSvg, finish, newCanvas, svgMarkup } from '../shared/canvas';
import { BACKDROPS, FRAMES, portraitStore, type BackdropId, type FrameId, type PortraitSettings } from './stores';
import '../shared/shared.css';
import './portrait.css';

const W = 300;
const H = 400;
const PLATE = { x: 45, y: 340, w: 210, h: 30, textY: 360, size: 12.5 };
const EXPORT_SCALE = 4;

/**
 * SAVE PORTRAIT – a panel of the Royal Atelier (lazy: loaded only when she
 * opens it). Her current look, framed: four frames × four backdrops, a
 * nameplate, saved as a PNG. Frame and backdrop are kept (prism:portrait:v1).
 */
export default function PortraitPanel({ look, onClose }: { look: AvatarConfig; onClose: () => void }) {
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    head.current?.focus({ preventScroll: false });
  }, []);
  const [s, setS] = useState<PortraitSettings>(() => portraitStore.load());
  const svgRef = useRef<SVGSVGElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');

  const set = (patch: Partial<PortraitSettings>) => {
    const next = { ...s, ...patch };
    setS(next);
    portraitStore.save(next);
  };

  const render = async (): Promise<Blob> => {
    const svg = svgRef.current;
    if (!svg) throw new Error('No portrait');
    // The SVG art goes through an <img> (no web fonts there), so the nameplate's words are drawn as canvas text.
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.querySelectorAll('.pt-plate-text').forEach((n) => n.remove());
    const w = W * EXPORT_SCALE;
    const h = H * EXPORT_SCALE;
    const { canvas, ctx } = await newCanvas(w, h);
    await drawSvg(ctx, svgMarkup(clone, w, h), 0, 0, w, h);
    if (s.nameplate) {
      ctx.font = `600 ${PLATE.size * EXPORT_SCALE}px ${FONTS.serif}`;
      ctx.fillStyle = '#4a3210';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(ROYAL_NAME, (W / 2) * EXPORT_SCALE, PLATE.textY * EXPORT_SCALE, (PLATE.w - 14) * EXPORT_SCALE);
    }
    return finish(canvas);
  };

  const frameOpts = FRAMES.map((f) => ({
    key: f,
    name: `${T.frames[f]} frame`,
    caption: T.frames[f],
    selected: s.frame === f,
    thumb: (
      <svg viewBox="0 0 130 130" aria-hidden="true" focusable="false">
        <Backdrop id={s.backdrop} uid={`${uid}tf${f}`} />
        <Frame id={f} uid={`${uid}tf${f}`} />
      </svg>
    ),
  }));
  const backdropOpts = BACKDROPS.map((b) => ({
    key: b,
    name: `${T.backdrops[b]} backdrop`,
    caption: T.backdrops[b],
    selected: s.backdrop === b,
    thumb: (
      <svg viewBox="40 60 220 220" aria-hidden="true" focusable="false">
        <Backdrop id={b} uid={`${uid}tb${b}`} />
      </svg>
    ),
  }));

  return (
    <section className="gx pt" aria-labelledby="pt-title">
      <h3 id="pt-title" ref={head} tabIndex={-1} className="pt-title serif">
        {T.title}
      </h3>
      <p className="gx__lead serif">{T.lead}</p>

      <div className="pt-stage">
        <svg ref={svgRef} className="pt-art" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={T.portraitLabel(T.frames[s.frame], T.backdrops[s.backdrop])}>
          <Backdrop id={s.backdrop} uid={uid} />
          <g transform="translate(55 40)">
            <PrincessAvatar config={look} size={285} />
          </g>
          <Frame id={s.frame} uid={uid} />
          {s.nameplate && <Nameplate uid={uid} />}
        </svg>
      </div>

      <SwatchRow id="pt-frame" label={T.rows.frame} options={frameOpts} onPick={(k) => set({ frame: k as FrameId })} />
      <SwatchRow id="pt-backdrop" label={T.rows.backdrop} options={backdropOpts} onPick={(k) => set({ backdrop: k as BackdropId })} />

      <div className="gx__actions pt-actions">
        <button type="button" className="btn btn--ghost btn--small pt-toggle" aria-pressed={s.nameplate} onClick={() => set({ nameplate: !s.nameplate })}>
          <span className="pt-toggle__box" aria-hidden="true" />
          {T.nameplate}
        </button>
        <ExportImageButton label={T.save} filename={T.filename} title={T.save} render={render} className="btn btn--gold btn--small" />
      </div>

      <button type="button" className="gx__link pt-link" onClick={onClose}>
        <Check size={16} aria-hidden="true" /> {T.done}
      </button>
    </section>
  );
}

function Nameplate({ uid }: { uid: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}pl`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbe6a6" />
          <stop offset="0.5" stopColor="#e7bd62" />
          <stop offset="1" stopColor="#c8963a" />
        </linearGradient>
      </defs>
      <rect x={PLATE.x} y={PLATE.y} width={PLATE.w} height={PLATE.h} rx="4" fill={`url(#${uid}pl)`} stroke="#7a5414" strokeWidth="1.2" />
      <rect x={PLATE.x + 3} y={PLATE.y + 3} width={PLATE.w - 6} height={PLATE.h - 6} rx="2.5" fill="none" stroke="#fff3c4" strokeOpacity="0.6" />
      {[PLATE.x + 7, PLATE.x + PLATE.w - 7].map((x) => (
        <circle key={x} cx={x} cy={PLATE.y + PLATE.h / 2} r="1.8" fill="#7a5414" />
      ))}
      <text className="pt-plate-text" x={W / 2} y={PLATE.textY} textAnchor="middle" fontFamily={FONTS.serif} fontWeight="600" fontSize={PLATE.size} fill="#4a3210">
        {ROYAL_NAME}
      </text>
    </g>
  );
}

/* ------------------------------------------------------------ backdrops */

const STARS = Array.from({ length: 34 }, (_, i) => ({ x: (i * 97 + 23) % 300, y: (i * 61 + 17) % 330, r: 0.6 + ((i * 7) % 5) * 0.28 }));

function Backdrop({ id, uid }: { id: BackdropId; uid: string }): ReactElement {
  const g = `${uid}bd`;
  switch (id) {
    case 'velvet':
      return (
        <g>
          <defs>
            <radialGradient id={g} cx="0.5" cy="0.4" r="0.75">
              <stop offset="0" stopColor="#a8274f" />
              <stop offset="0.55" stopColor="#5e0f2c" />
              <stop offset="1" stopColor="#2c0716" />
            </radialGradient>
          </defs>
          <rect width={W} height={H} fill={`url(#${g})`} />
          {[30, 75, 120, 165, 210, 255].map((x, i) => (
            <path key={x} d={`M${x} 0 Q${x + (i % 2 ? 12 : -12)} 200 ${x} ${H}`} stroke={i % 2 ? '#2c0716' : '#c74a72'} strokeOpacity={i % 2 ? 0.35 : 0.18} strokeWidth="16" fill="none" />
          ))}
          <path d={`M0 0 H${W} V30 Q225 70 150 40 Q75 70 0 30 Z`} fill="#4a0b22" opacity="0.85" />
          <path d="M0 30 Q75 70 150 40 Q225 70 300 30" fill="none" stroke="#f2c66d" strokeWidth="2" strokeOpacity="0.8" />
        </g>
      );
    case 'garden':
      return (
        <g>
          <defs>
            <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#e6f3fb" />
              <stop offset="0.55" stopColor="#cfe8cf" />
              <stop offset="1" stopColor="#86b98a" />
            </linearGradient>
          </defs>
          <rect width={W} height={H} fill={`url(#${g})`} />
          <path d="M60 330 V150 Q60 80 150 80 Q240 80 240 150 V330" fill="none" stroke="#7fae7f" strokeWidth="14" strokeOpacity="0.55" />
          {[70, 110, 150, 190, 230].map((x, i) => (
            <circle key={x} cx={x} cy={95 + Math.abs(2 - i) * 12} r="5" fill="#f4a6c0" opacity="0.85" />
          ))}
          {Array.from({ length: 9 }, (_, i) => (
            <circle key={i} cx={i * 38 - 2} cy={350} r="34" fill={i % 2 ? '#6c9f70' : '#78ad7b'} />
          ))}
          {[20, 64, 118, 182, 236, 280].map((x, i) => (
            <circle key={x} cx={x} cy={330 + (i % 3) * 9} r="3.4" fill={i % 2 ? '#fff6ec' : '#f4a6c0'} />
          ))}
        </g>
      );
    case 'night':
      return (
        <g>
          <defs>
            <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#081733" />
              <stop offset="1" stopColor="#233f7c" />
            </linearGradient>
          </defs>
          <rect width={W} height={H} fill={`url(#${g})`} />
          {STARS.map((st, i) => (
            <circle key={i} cx={st.x} cy={st.y} r={st.r} fill="#e9f2fc" opacity={0.5 + (i % 3) * 0.2} />
          ))}
          <path d="M238 52 a24 24 0 1 0 22 34 a19 19 0 1 1 -22 -34 Z" fill="#fff3c4" opacity="0.9" />
          <path d={sparklePath(64, 70, 6)} fill="#e9f2fc" />
          <path d={sparklePath(250, 180, 4)} fill="#e9f2fc" />
        </g>
      );
    default:
      return (
        <g>
          <defs>
            <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fdf8ee" />
              <stop offset="1" stopColor="#eadcbc" />
            </linearGradient>
            <pattern id={`${g}d`} width="36" height="36" patternUnits="userSpaceOnUse">
              <path d="M18 2 L34 18 L18 34 L2 18 Z" fill="none" stroke="#dcc99f" strokeWidth="1" />
              <circle cx="18" cy="18" r="2" fill="#dcc99f" />
            </pattern>
          </defs>
          <rect width={W} height={H} fill={`url(#${g})`} />
          <rect width={W} height={H} fill={`url(#${g}d)`} opacity="0.7" />
        </g>
      );
  }
}

/* ------------------------------------------------------------ frames */

const RING = `M0 0H${W}V${H}H0Z M24 24V${H - 24}H${W - 24}V24Z`;
const CORNERS: [number, number][] = [
  [12, 12],
  [W - 12, 12],
  [12, H - 12],
  [W - 12, H - 12],
];

/** Points every `step` along the middle of the frame border. */
function alongBorder(step: number, inset = 12): [number, number][] {
  const pts: [number, number][] = [];
  for (let x = inset + step; x < W - inset - step / 2; x += step) pts.push([x, inset], [x, H - inset]);
  for (let y = inset + step; y < H - inset - step / 2; y += step) pts.push([inset, y], [W - inset, y]);
  return pts;
}
const FLOWERS = alongBorder(34);
const SPARKS = alongBorder(29).filter(([x, y]) => !(y < 20 && Math.abs(x - 150) < 16)).map(([x, y], i) => ({ x, y, r: 2.6 + (i % 3) * 1.3 }));

function Frame({ id, uid }: { id: FrameId; uid: string }): ReactElement {
  const g = `${uid}fr`;
  switch (id) {
    case 'gilded':
      return (
        <g>
          <defs>
            <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff0b8" />
              <stop offset="0.3" stopColor="#e1b04f" />
              <stop offset="0.55" stopColor="#a7761f" />
              <stop offset="0.8" stopColor="#f2cf78" />
              <stop offset="1" stopColor="#b8892f" />
            </linearGradient>
          </defs>
          <path d={RING} fillRule="evenodd" fill={`url(#${g})`} />
          <rect x="3" y="3" width={W - 6} height={H - 6} fill="none" stroke="#fff3c4" strokeOpacity="0.55" strokeWidth="1.5" />
          <rect x="11" y="11" width={W - 22} height={H - 22} fill="none" stroke="#7a5414" strokeOpacity="0.55" strokeWidth="3" strokeDasharray="0.1 6" strokeLinecap="round" />
          <rect x="22" y="22" width={W - 44} height={H - 44} fill="none" stroke="#6b4710" strokeWidth="2.5" />
          {CORNERS.map(([x, y]) => (
            <g key={`${x}${y}`}>
              <circle cx={x} cy={y} r="10" fill={`url(#${g})`} stroke="#7a5414" strokeWidth="1.4" />
              <circle cx={x} cy={y} r="3.6" fill="#fff3c4" />
            </g>
          ))}
          <path d="M136 16 L133 4 L141 9 L150 1 L159 9 L167 4 L164 16 Z" fill="#fff0b8" stroke="#7a5414" strokeWidth="1.2" strokeLinejoin="round" />
        </g>
      );
    case 'floral':
      return (
        <g>
          <path d={RING} fillRule="evenodd" fill="#f8e3ea" />
          <rect x="23" y="23" width={W - 46} height={H - 46} fill="none" stroke="#d98aa6" strokeWidth="2" />
          <rect x="2.5" y="2.5" width={W - 5} height={H - 5} fill="none" stroke="#e7a3bb" strokeWidth="1.5" />
          {FLOWERS.map(([x, y], i) => (
            <g key={i}>
              <ellipse cx={x + 7} cy={y + 3} rx="4.5" ry="2.2" fill="#8fbf8a" transform={`rotate(${i * 47} ${x} ${y})`} />
              {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx={x + Math.cos((a * Math.PI) / 180) * 4} cy={y + Math.sin((a * Math.PI) / 180) * 4} r="3.6" fill={i % 3 === 0 ? '#f7c6d6' : '#f4a6c0'} />
              ))}
              <circle cx={x} cy={y} r="2.3" fill="#f2c66d" />
            </g>
          ))}
          {CORNERS.map(([x, y]) => (
            <g key={`${x}${y}`}>
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <circle key={a} cx={x + Math.cos((a * Math.PI) / 180) * 6} cy={y + Math.sin((a * Math.PI) / 180) * 6} r="5" fill="#e7a3bb" />
              ))}
              <circle cx={x} cy={y} r="4" fill="#f2c66d" />
            </g>
          ))}
        </g>
      );
    case 'starlit':
      return (
        <g>
          <defs>
            <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#1f3a78" />
              <stop offset="1" stopColor="#0a1733" />
            </linearGradient>
          </defs>
          <path d={RING} fillRule="evenodd" fill={`url(#${g})`} />
          <rect x="23" y="23" width={W - 46} height={H - 46} fill="none" stroke="#a8dfff" strokeOpacity="0.8" strokeWidth="1.5" />
          <rect x="2.5" y="2.5" width={W - 5} height={H - 5} fill="none" stroke="#d8e4f2" strokeOpacity="0.6" strokeWidth="1" />
          {SPARKS.map((p, i) => (
            <path key={i} d={sparklePath(p.x, p.y, p.r)} fill={i % 4 === 0 ? '#f2c66d' : '#e9f2fc'} opacity={0.65 + (i % 3) * 0.15} />
          ))}
          <path d="M146 4 a8 8 0 1 0 9 12 a6.5 6.5 0 1 1 -9 -12 Z" fill="#fff3c4" />
        </g>
      );
    default:
      return (
        <g>
          <path d={RING} fillRule="evenodd" fill="#fbf7ef" />
          <rect x="0.75" y="0.75" width={W - 1.5} height={H - 1.5} fill="none" stroke="#d8cfc0" strokeWidth="1.5" />
          <rect x="23.5" y="23.5" width={W - 47} height={H - 47} fill="none" stroke="#3b2a1e" strokeWidth="1" />
        </g>
      );
  }
}
