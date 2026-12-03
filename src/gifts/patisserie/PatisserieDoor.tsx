import { useEffect, useRef, useState } from 'react';
import { BookOpen, Coffee, Sparkles } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { doorCopy as T } from '../../content/patisserie';
import { FONTS } from '../shared/canvas';
import type { GiftBodyProps } from '../registry';
import { grimoireStore, type DessertLook } from './dessert';
import { Dessert } from './DessertArt';
import { describeDessert } from './words';
import '../shared/shared.css';
import './patisserie.css';

const CASE: DessertLook[] = [
  { base: 'layer', flavour: 'strawberry', frosting: 'swirl', toppings: ['berries'], finish: 'none' },
  { base: 'macarons', flavour: 'pistachio', frosting: 'swirl', toppings: ['gold'], finish: 'none' },
  { base: 'tart', flavour: 'lemon', frosting: 'ruffle', toppings: ['citrus'], finish: 'dusting' },
];

/** #6 THE LITTLE ROYAL PATISSERIE – tap the doors: a bell, warm light, a welcome and the display case. */
export default function PatisserieDoor({ reduced, onOpenGift }: GiftBodyProps) {
  const [open, setOpen] = useState(false);
  const [latest] = useState(() => grimoireStore.load()[0] ?? null);
  const welcome = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (open) {
      const id = setTimeout(() => welcome.current?.focus({ preventScroll: true }), reduced ? 0 : 900);
      return () => clearTimeout(id);
    }
  }, [open, reduced]);

  const enter = () => {
    if (open) return;
    setOpen(true);
    audio.init();
    // the shop bell: two bright notes
    audio.chime(6);
    setTimeout(() => audio.chime(4), 220);
  };

  const shown = latest ? [latest, CASE[1], CASE[2]] : CASE;
  const shop = <Shopfront open={open} />;
  return (
    <div className="gx pd">
      <p className="gx__lead serif">{T.lead}</p>
      <div className={`gx__stage pd-stage ${open ? 'is-open' : ''} ${reduced ? 'is-still' : ''}`}>
        {open ? (
          <div role="img" aria-label={T.shopLabel(true)}>
            {shop}
          </div>
        ) : (
          <button type="button" className="pd-shop" onClick={enter} tabIndex={-1} aria-hidden="true">
            {shop}
          </button>
        )}
      </div>

      {!open ? (
        <div className="gx__actions">
          <button type="button" className="btn btn--gold" onClick={enter}>
            {T.open}
          </button>
        </div>
      ) : (
        <>
          <p ref={welcome} tabIndex={-1} className="pd-welcome serif">
            {T.welcome}
          </p>
          <section className="pd-case" aria-label={T.caseLabel}>
            <ul className="pd-case__shelf" role="list">
              {shown.map((d, i) => (
                <li key={i} className="pd-case__item" style={{ ['--i' as string]: i }}>
                  <Dessert look={d} label={describeDessert(d)} />
                </li>
              ))}
            </ul>
          </section>
          <div className="pd-links">
            <button type="button" className="gx__link" onClick={() => onOpenGift('dessert-atelier')}>
              <Sparkles size={16} aria-hidden="true" /> {T.links.atelier}
            </button>
            <button type="button" className="gx__link" onClick={() => onOpenGift('afternoon-tea')}>
              <Coffee size={16} aria-hidden="true" /> {T.links.tea}
            </button>
            <button type="button" className="gx__link" onClick={() => onOpenGift('grimoire')}>
              <BookOpen size={16} aria-hidden="true" /> {T.links.grimoire}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** viewBox 0 0 300 330: a striped awning, a sign, two windows and the double doors with a bell. */
function Shopfront({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 300 330" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="pd-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbe9dc" />
          <stop offset="1" stopColor="#f3d3c4" />
        </linearGradient>
        <radialGradient id="pd-warm" cx="0.5" cy="0.6" r="0.6">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset="0.6" stopColor="#ffcf7a" />
          <stop offset="1" stopColor="#f2a65c" />
        </radialGradient>
        <linearGradient id="pd-spill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.7" />
          <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* night street */}
      <rect width="300" height="330" fill="#0c1a36" />
      <rect y="300" width="300" height="30" fill="#1c2546" />
      {/* the building */}
      <rect x="20" y="40" width="260" height="262" fill="url(#pd-wall)" />
      <path d="M14 40 H286 L278 26 H22 Z" fill="#d98aa6" />
      {/* sign */}
      <rect x="80" y="52" width="140" height="32" rx="16" fill="#5a3b1c" stroke="#f2c66d" strokeWidth="2" />
      <text x="150" y="74" textAnchor="middle" fontFamily={FONTS.serif} fontStyle="italic" fontWeight="600" fontSize="19" fill="#fff3c4">
        {T.sign}
      </text>
      {/* awning */}
      <path d="M20 96 H280 V120 H20 Z" fill="#fff7ea" />
      {Array.from({ length: 13 }, (_, i) => (
        <rect key={i} x={20 + i * 20} y="96" width="10" height="24" fill="#f4a6c0" />
      ))}
      <path d={`M20 120 ${Array.from({ length: 13 }, () => `q10 12 20 0`).join(' ')}`} fill="#f4a6c0" />
      {/* windows */}
      {[38, 202].map((x) => (
        <g key={x}>
          <rect x={x} y="150" width="60" height="80" rx="4" fill={open ? '#ffe3a8' : '#3a3550'} stroke="#c99556" strokeWidth="3" />
          <path d={`M${x + 30} 150 V230 M${x} 190 H${x + 60}`} stroke="#c99556" strokeWidth="2" />
          <ellipse cx={x + 30} cy="226" rx="24" ry="4" fill="#fff" opacity="0.6" />
          <circle cx={x + 20} cy="218" r="7" fill="#f4a6c0" />
          <circle cx={x + 40} cy="216" r="8" fill="#b9dba0" />
        </g>
      ))}
      {/* doorway, warm light behind the doors */}
      <rect x="110" y="150" width="80" height="150" rx="3" fill="#2a1d14" />
      <rect className="pd-light" x="110" y="150" width="80" height="150" rx="3" fill="url(#pd-warm)" />
      <path className="pd-spill" d="M110 300 H190 L230 330 H70 Z" fill="url(#pd-spill)" />
      <g className="pd-door pd-door--l">
        <rect x="110" y="150" width="40" height="150" fill="#7a3a52" stroke="#4a1f30" strokeWidth="2" />
        <rect x="117" y="160" width="26" height="70" rx="13" fill="#ffd89a" opacity={open ? 0.9 : 0.35} />
        <circle cx="144" cy="250" r="2.6" fill="#f2c66d" />
      </g>
      <g className="pd-door pd-door--r">
        <rect x="150" y="150" width="40" height="150" fill="#7a3a52" stroke="#4a1f30" strokeWidth="2" />
        <rect x="157" y="160" width="26" height="70" rx="13" fill="#ffd89a" opacity={open ? 0.9 : 0.35} />
        <circle cx="156" cy="250" r="2.6" fill="#f2c66d" />
      </g>
      {/* the bell */}
      <path d="M150 132 V140" stroke="#c99556" strokeWidth="2" />
      <g className="pd-bell">
        <path d="M142 150 Q142 138 150 138 Q158 138 158 150 L161 153 H139 Z" fill="#f2c66d" stroke="#a7761f" strokeWidth="1.5" />
        <circle cx="150" cy="155" r="2.4" fill="#a7761f" />
      </g>
      {/* lamps */}
      {[16, 284].map((x) => (
        <g key={x}>
          <rect x={x - 2} y="150" width="4" height="150" fill="#2a2340" />
          <circle cx={x} cy="146" r="8" fill="#ffd89a" opacity="0.9" />
        </g>
      ))}
    </svg>
  );
}
