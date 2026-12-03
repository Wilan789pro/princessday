import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { companionCopy as T } from '../../content/dragons';
import { ROYAL_NAME } from '../../content/royal';
import { loadAvatar } from '../../avatar/config';
import { sparklePath } from '../../avatar/parts';
import { PrincessAvatar } from '../../components/Avatar/PrincessAvatar';
import type { GiftBodyProps } from '../registry';
import { ExportImageButton } from '../shared/ExportImageButton';
import { SavedToast } from '../shared/SavedToast';
import { FONTS, drawSvg, finish, newCanvas, svgMarkup } from '../shared/canvas';
import { NAME_MAX, cleanName, shownLook } from './dragon';
import { Dragon } from './DragonArt';
import { useDragon } from './useDragon';
import '../shared/shared.css';
import './dragons.css';

const W = 300;
const H = 420;
const SCALE = 4;

interface Line {
  text: string;
  y: number;
  size: number;
  weight: number;
  italic?: boolean;
  font: keyof typeof FONTS;
  colour: string;
  caps?: boolean;
}

/** The certificate's words: drawn as SVG text on screen and as canvas text in the PNG (fonts load there). */
export function certificateLines(name: string): Line[] {
  const n = name.trim() || T.certFallbackName;
  return [
    { text: T.certTitle, y: 48, size: 16.5, weight: 600, font: 'serif', colour: '#5a3b1c' },
    { text: T.certLine, y: 72, size: 11.5, weight: 500, italic: true, font: 'serif', colour: '#6b4a2a' },
    { text: ROYAL_NAME, y: 98, size: 17, weight: 600, font: 'serif', colour: '#8a5a20' },
    { text: T.certAnd, y: 118, size: 11.5, weight: 500, italic: true, font: 'serif', colour: '#6b4a2a' },
    { text: n, y: 144, size: n.length > 12 ? Math.max(16, Math.round(24 - (n.length - 12) * 1.1)) : 24, weight: 600, font: 'serif', colour: '#8a5a20' },
    { text: T.certSeal, y: 372, size: 7.5, weight: 500, font: 'mono', colour: '#8a6a3c', caps: true },
    { text: T.certFoot, y: 392, size: 12, weight: 500, italic: true, font: 'serif', colour: '#5a3b1c' },
  ];
}

const capsOf = (s: string) => s.toUpperCase().split('').join(String.fromCharCode(8202));

/** #19 THE DRAGON COMPANION – she names her dragon; a Certificate of Royal Companionship to keep as a PNG. */
export default function DragonCompanion({ reduced, onOpenGift }: GiftBodyProps) {
  const [d, update] = useDragon();
  const [look] = useState(loadAvatar);
  const [name, setName] = useState(d.name);
  const [saved, setSaved] = useState(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const first = useRef(true);
  const dragonLook = shownLook(d);

  // autosave the name a moment after she stops typing
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = setTimeout(() => {
      update({ ...d, name: cleanName(name).trim() });
      setSaved((n) => n + 1);
    }, 600);
    return () => clearTimeout(id);
  }, [name]);

  const lines = certificateLines(name);

  const render = async (): Promise<Blob> => {
    const svg = svgRef.current;
    if (!svg) throw new Error('No certificate');
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.querySelectorAll('.cc-text').forEach((n) => n.remove());
    const w = W * SCALE;
    const h = H * SCALE;
    const { canvas, ctx } = await newCanvas(w, h);
    await drawSvg(ctx, svgMarkup(clone, w, h), 0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    for (const l of lines) {
      ctx.font = `${l.italic ? 'italic ' : ''}${l.weight} ${l.size * SCALE}px ${FONTS[l.font]}`;
      ctx.fillStyle = l.colour;
      ctx.fillText(l.caps ? capsOf(l.text) : l.text, (W / 2) * SCALE, l.y * SCALE, (W - 50) * SCALE);
    }
    return finish(canvas);
  };

  const shown = name.trim() || T.certFallbackName;
  return (
    <div className="gx cc">
      <p className="gx__lead serif">{T.lead}</p>

      <div className="gx__field cc-field">
        <label htmlFor="cc-name">{T.nameLabel}</label>
        <input
          id="cc-name"
          className="gx__input"
          type="text"
          value={name}
          maxLength={NAME_MAX}
          placeholder={T.namePlaceholder}
          autoComplete="off"
          enterKeyHint="done"
          onChange={(e) => setName(cleanName(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          }}
        />
      </div>
      <SavedToast signal={saved} text={name.trim() ? T.perched : 'Saved'} />

      <div className="cc-stage">
        <svg ref={svgRef} className="cc-art" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={T.certLabel(shown)}>
          <defs>
            <linearGradient id="cc-paper" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fdf6e6" />
              <stop offset="1" stopColor="#f0dfbd" />
            </linearGradient>
            <radialGradient id="cc-glow" cx="0.5" cy="0.6" r="0.55">
              <stop offset="0" stopColor="#fff3c4" stopOpacity="0.9" />
              <stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width={W} height={H} rx="6" fill="url(#cc-paper)" />
          <rect x="9" y="9" width={W - 18} height={H - 18} rx="3" fill="none" stroke="#b8892f" strokeWidth="2" />
          <rect x="15" y="15" width={W - 30} height={H - 30} rx="2" fill="none" stroke="#b8892f" strokeOpacity="0.45" strokeWidth="1" />
          {[
            [15, 15],
            [W - 15, 15],
            [15, H - 15],
            [W - 15, H - 15],
          ].map(([x, y]) => (
            <path key={`${x}${y}`} d={sparklePath(x, y, 7)} fill="#d9a943" />
          ))}
          <path d="M70 58 H230" stroke="#b8892f" strokeOpacity="0.5" strokeWidth="1" />
          <ellipse cx="150" cy="262" rx="130" ry="90" fill="url(#cc-glow)" />
          <path d="M28 346 Q150 326 272 346" fill="none" stroke="#b8892f" strokeOpacity="0.45" strokeWidth="1.2" />
          <g transform="translate(18 152)">
            <PrincessAvatar config={look} size={192} />
          </g>
          <Dragon look={dragonLook} live={!reduced} x={142} y={204} size={142} />
          {[
            [148, 176, 4],
            [262, 200, 3],
            [130, 320, 3],
          ].map(([x, y, r]) => (
            <path key={x} d={sparklePath(x, y, r)} fill="#d9a943" opacity="0.8" />
          ))}
          {/* wax seal */}
          <g transform="translate(252 364)">
            <circle r="17" fill="#a8274f" />
            <circle r="12.5" fill="none" stroke="#7a1636" strokeWidth="1.4" />
            <path d="M-7 4 L-8 -5 L-3.5 -1.5 L0 -7 L3.5 -1.5 L8 -5 L7 4 Z" fill="#e7a0b6" />
          </g>
          {lines.map((l) => (
            <text
              key={l.y}
              className="cc-text"
              x={W / 2}
              y={l.y}
              textAnchor="middle"
              fontFamily={FONTS[l.font]}
              fontWeight={l.weight}
              fontStyle={l.italic ? 'italic' : undefined}
              fontSize={l.size}
              fill={l.colour}
              letterSpacing={l.caps ? '0.14em' : undefined}
            >
              {l.caps ? l.text.toUpperCase() : l.text}
            </text>
          ))}
        </svg>
      </div>

      <div className="gx__actions">
        <ExportImageButton label={T.save} filename={T.filename} title={T.certTitle} render={render} className="btn btn--gold btn--small" />
      </div>

      {!d.hatched && (
        <p className="gx__note">
          {T.noDragon}{' '}
          <button type="button" className="gx__link" onClick={() => onOpenGift('design-dragon')}>
            <Sparkles size={16} aria-hidden="true" /> {T.designOwn}
          </button>
        </p>
      )}
    </div>
  );
}
