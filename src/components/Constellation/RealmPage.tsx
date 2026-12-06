import { motion } from 'framer-motion';
import { Cake, Check, Disc3, Egg, Flame, Gem, Gift, Mail, Mails, Palette, Plane, Shirt, Sparkles, Utensils, X, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, type ReactElement } from 'react';
import { giftCopy, giftsInRealm, type Gift as GiftT, type Realm, type RealmId } from '../../content/gifts';
import { NUMERALS, giftDone, giftUnlocked, type Journey } from '../../constellation/journey';
import { pauseSky } from '../../utils/skyPause';
import { Glow } from '../Glow';

const GIFT_ICON: Record<string, LucideIcon> = {
  'royal-cake': Cake,
  'royal-atelier': Shirt,
  'listening-lounge': Disc3,
  'bracelet-studio': Gem,
  'dragon-egg': Egg,
  'design-dragon': Palette,
  dracarys: Flame,
  'royal-letter': Mail,
  'star-jar': Sparkles,
  'open-when': Mails,
  'feed-grow': Utensils,
  'dragon-flight': Plane,
};

interface Props {
  realm: Realm;
  journey: Journey;
  reduced: boolean;
  /** A gift is open on top: hide this page from the accessibility tree and focus order. */
  covered: boolean;
  onOpenGift: (id: string, el: HTMLElement) => void;
  onClose: () => void;
}

/**
 * One realm's page: a full-screen scene with its name, a short line and its
 * gifts as cards. Escape, the close buttons and the back gesture close it.
 */
export function RealmPage({ realm, journey, reduced, covered, onOpenGift, onClose }: Props) {
  const page = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const gifts = giftsInRealm(realm.id);

  useEffect(() => {
    closeBtn.current?.focus({ preventScroll: true });
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    pauseSky(true);
    return () => {
      document.body.style.overflow = prev;
      pauseSky(false);
    };
  }, []);

  useEffect(() => {
    if (covered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !page.current) return;
      const items = page.current.querySelectorAll<HTMLElement>('button:not([disabled]), [href]');
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [covered, onClose]);

  return (
    <motion.div
      ref={page}
      className={`realm realm--${realm.id} ${covered ? 'is-covered' : ''} ${reduced ? 'is-still' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="realm-title"
      aria-hidden={covered || undefined}
      style={{ ['--realm' as string]: realm.colour, ['--realm-soft' as string]: realm.soft }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0.2 : 0.45 }}
    >
      <div className="realm__panel">
        <div className="realm__top">
          <button ref={closeBtn} type="button" className="realm__x" onClick={onClose} aria-label={giftCopy.realmCloseLabel(realm.name)}>
            <X size={22} />
          </button>
        </div>
        {/* the realm's scene: a band above the title, never behind the words */}
        <div className="realm__scene" aria-hidden="true">
          <RealmScene id={realm.id} />
        </div>
        <motion.div
          className="realm__hero"
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        >
          <p className="realm__star">Star {NUMERALS[realm.star - 1]}</p>
          <h2 id="realm-title" className="realm__name serif">
            {realm.name}
          </h2>
          <p className="realm__line serif">{realm.line}</p>
        </motion.div>
        <ul className="realm__cards" role="list">
          {gifts.map((g, i) => (
            <motion.li
              key={g.id}
              initial={reduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.25 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
            >
              <GiftCard gift={g} n={i + 1} journey={journey} onOpen={onOpenGift} />
            </motion.li>
          ))}
        </ul>
        <button type="button" className="btn btn--ghost realm__back" onClick={onClose}>
          {giftCopy.realmClose}
        </button>
      </div>
    </motion.div>
  );
}

const TWINKLES = Array.from({ length: 26 }, (_, i) => ({ x: (i * 53 + 11) % 400, y: (i * 37 + 9) % 200, r: 0.6 + (i % 4) * 0.35 }));

function Sky({ fade }: { fade: string }) {
  return (
    <g>
      {TWINKLES.map((t, i) => (
        <circle key={i} className={i % 3 ? undefined : 'realm-twinkle'} style={{ animationDelay: `${-i * 0.37}s` }} cx={t.x} cy={t.y} r={t.r} fill="#f4f8ff" opacity={0.35 + (i % 3) * 0.2} />
      ))}
      <rect x="0" y="200" width="400" height="100" fill={`url(#${fade})`} />
    </g>
  );
}

/** A quiet, original scene for each realm (viewBox 400 × 300), shown as a band above the realm's title. */
function RealmScene({ id }: { id: RealmId }): ReactElement {
  const fade = `realm-fade-${id}`;
  const defs = (stop: string) => (
    <defs>
      <linearGradient id={fade} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={stop} stopOpacity="0" />
        <stop offset="1" stopColor={stop} stopOpacity="1" />
      </linearGradient>
    </defs>
  );
  switch (id) {
    case 'kingdom':
      return (
        <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
          {defs('#0e1530')}
          <Sky fade={fade} />
          {/* the moon sits left, well clear of the close (X) button top right */}
          <circle cx="84" cy="92" r="20" fill="#fff3c4" opacity="0.85" />
          {/* a castle on a hill */}
          <path d="M0 250 Q200 196 400 250 V300 H0 Z" fill="#141a3c" />
          <g fill="#1d2552" stroke="#f2c66d" strokeOpacity="0.35" strokeWidth="1">
            <path d="M150 230 V170 H162 V160 H170 V170 H182 V150 L196 132 L210 150 V170 H222 V160 H230 V170 H242 V230 Z" />
            <path d="M128 230 V186 L139 174 L150 186 V230 Z M242 230 V186 L253 174 L264 186 V230 Z" />
          </g>
          {[[190, 190], [204, 190], [158, 200], [232, 200]].map(([x, y]) => (
            <rect key={`${x}${y}`} x={x} y={y} width="6" height="10" rx="3" fill="#ffd98a" opacity="0.85" />
          ))}
          <path d="M196 132 V116 L210 121 L196 126" fill="#f2c66d" />
        </svg>
      );
    case 'lounge':
      return (
        <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
          {defs('#160f2c')}
          <Sky fade={fade} />
          {/* fairy lights on a wire */}
          <path d="M0 40 Q100 76 200 52 Q300 28 400 64" fill="none" stroke="#3b2f55" strokeWidth="1.5" />
          {Array.from({ length: 11 }, (_, i) => {
            const x = 18 + i * 36;
            const y = i < 6 ? 40 + Math.sin((x / 200) * Math.PI) * 24 : 52 - Math.sin(((x - 200) / 200) * Math.PI) * 18;
            return <circle key={i} className="realm-twinkle" style={{ animationDelay: `${-i * 0.5}s` }} cx={x} cy={y + 6} r="4" fill={['#fff3c4', '#f4a6c0', '#a8dfff', '#c9a8f4'][i % 4]} />;
          })}
          {/* a record, a lamp's glow */}
          <Glow cx={300} cy={190} r={80} colour="#c9a8f4" strength={0.2} />
          <circle cx="110" cy="200" r="46" fill="#0d0a18" stroke="#3b2f55" strokeWidth="2" />
          <circle cx="110" cy="200" r="30" fill="none" stroke="#2a2340" strokeWidth="1" />
          <circle cx="110" cy="200" r="10" fill="#c9a8f4" />
          <path d="M80 182 Q96 172 112 175" stroke="#fff" strokeOpacity="0.25" strokeWidth="2" fill="none" />
        </svg>
      );
    case 'dragon':
      return (
        <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
          {defs('#16122e')}
          <Sky fade={fade} />
          <path d="M282 64 a26 26 0 1 0 24 36 a20 20 0 1 1 -24 -36 Z" fill="#fff3c4" opacity="0.85" />
          {/* mountains and still water */}
          <path d="M0 230 L70 150 L120 200 L190 120 L260 210 L320 160 L400 230 V300 H0 Z" fill="#221a40" />
          <path d="M190 120 L212 146 L198 142 L190 152 L180 140 L170 146 Z" fill="#e8e4f6" opacity="0.5" />
          <rect x="0" y="232" width="400" height="68" fill="#120f26" />
          {[60, 140, 250, 330].map((x, i) => (
            <g key={x}>
              <rect className="realm-flame" x={x - 6} y={80 + i * 18} width="12" height="16" rx="4" fill="#ffb565" opacity="0.9" />
              <rect x={x - 6} y={262 - i * 4} width="12" height="5" rx="2" fill="#ffb565" opacity="0.25" />
            </g>
          ))}
        </svg>
      );
    case 'heart':
      return (
        <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id={fade} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3e1a2a" stopOpacity="0" />
              <stop offset="1" stopColor="#2a1220" stopOpacity="1" />
            </linearGradient>
            <radialGradient id={`${fade}-glow`} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#ffd9a0" stopOpacity="0.55" />
              <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* candlelight and drifting petals */}
          {[[90, 168, 1], [200, 150, 1.25], [310, 172, 0.9]].map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
              <circle r="44" fill={`url(#${fade}-glow)`} />
              <rect x="-9" y="10" width="18" height="46" rx="3" fill="#f6e7d4" />
              <path className="realm-flame" d="M0 -10 C7 -2 6 8 0 10 C-6 8 -7 -2 0 -10 Z" fill="#ffcf73" />
            </g>
          ))}
          {[[40, 60], [130, 34], [270, 52], [350, 96], [60, 130], [370, 30]].map(([x, y], i) => (
            <path key={i} className="realm-twinkle" style={{ animationDelay: `${-i * 0.6}s` }} transform={`translate(${x} ${y}) rotate(${i * 40})`} d="M0 -6 C5 -6 7 0 0 7 C-7 0 -5 -6 0 -6 Z" fill="#f4a6c0" opacity="0.7" />
          ))}
          <rect x="0" y="200" width="400" height="100" fill={`url(#${fade})`} />
        </svg>
      );
    default:
      return <svg viewBox="0 0 400 300" />;
  }
}

/**
 * One gift's card. Done: its name and a tick. Next: its name, glowing. Still
 * sealed: a "?" and nothing else – its name is not in the markup.
 */
export function GiftCard({ gift: g, n, journey, onOpen }: { gift: GiftT; n: number; journey: Journey; onOpen: (id: string, el: HTMLElement) => void }) {
  if (!giftUnlocked(journey, g.id)) {
    return (
      <div className="realm-card is-sealed" role="img" aria-label={giftCopy.sealedGift(n)}>
        <span className="realm-card__icon" aria-hidden="true">
          ?
        </span>
        <span className="realm-card__body" aria-hidden="true">
          <span className="realm-card__title">?</span>
          <span className="realm-card__tagline">{giftCopy.notYet}</span>
        </span>
      </div>
    );
  }
  const Icon = GIFT_ICON[g.id] ?? Gift;
  const done = giftDone(journey, g.id);
  const title = g.title;
  return (
    <button
      type="button"
      className={`realm-card ${done ? 'is-done' : 'is-next'}`}
      onClick={(e) => onOpen(g.id, e.currentTarget)}
      aria-label={`${giftCopy.open(title)}. ${g.tagline} ${done ? giftCopy.visited : giftCopy.next}.`}
    >
      <span className="realm-card__icon" aria-hidden="true">
        <Icon size={26} />
      </span>
      <span className="realm-card__body" aria-hidden="true">
        <span className="realm-card__title">{title}</span>
        <span className="realm-card__tagline">{g.tagline}</span>
      </span>
      <span className={`realm-card__dot ${done ? 'is-on' : ''}`} aria-hidden="true">
        {done && <Check size={12} />}
      </span>
    </button>
  );
}
