import { motion } from 'framer-motion';
import { Crown, Feather, Flame, Heart, Music, Sparkles, X } from 'lucide-react';
import { Suspense, useEffect, useRef, useState } from 'react';
import { CONTINUE_ONLY_AFTER_MOMENT, giftCopy, type Gift, type Realm, type RealmId } from '../../content/gifts';
import { TEST_CLOCK_ENABLED } from '../../utils/clock';
import { GIFT_BODIES } from '../../gifts/registry';
import { pauseSky } from '../../utils/skyPause';
import { ChunkBoundary } from '../../utils/chunks';
import { Glow } from '../Glow';


const REALM_ICON: Record<RealmId, typeof Crown> = {
  kingdom: Crown,
  lounge: Music,
  dragon: Flame,
  heart: Heart,
  finale: Sparkles,
};

interface Props {
  gift: Gift;
  realm: Realm;
  reduced: boolean;
  onClose: () => void;
  /** Open another gift in place (links between gifts). */
  onOpenGift?: (id: string) => void;
  /** This gift's moment has already happened. */
  done?: boolean;
  /** The gift reports its main moment (candles blown, letter read…). */
  onMoment?: () => void;
  /** "Continue ✨" – on to the next step of the journey (none for the finale). */
  onContinue?: () => void;
}

/** "Continue ✨" shows after this long even without any interaction – nothing can lock her out. */
export const CONTINUE_AFTER_MS = 20_000;

/**
 * One gift, opened from its star: a full-screen sheet on phones, a centred
 * panel on larger screens. Escape, the close buttons and the browser back
 * gesture all close it; focus stays inside while it is open.
 */
export function GiftFrame({ gift, realm, reduced, onClose, onOpenGift = () => {}, done = false, onMoment = () => {}, onContinue }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const Icon = REALM_ICON[gift.realm];
  const finale = gift.kind === 'finale';
  /** Any tap inside the gift, or the timer, offers "Continue ✨". */
  const [touched, setTouched] = useState(false);
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setWaited(true), CONTINUE_AFTER_MS);
    return () => window.clearTimeout(t);
  }, []);
  // Feed & Grow: "Continue" only once her dragon is fully grown (its moment) – never on a tap or the timer.
  const strict = CONTINUE_ONLY_AFTER_MOMENT.includes(gift.id);
  const canContinue = !!onContinue && (done || (!strict && (touched || waited)));

  useEffect(() => {
    (closeBtn.current ?? panel.current?.querySelector<HTMLElement>('.gift__back'))?.focus({ preventScroll: true });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    pauseSky(true);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !panel.current) return;
      // Keep keyboard focus inside the gift.
      const items = panel.current.querySelectorAll<HTMLElement>('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])');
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
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      pauseSky(false);
    };
  }, [onClose]);

  const p = giftCopy.placeholder;
  // Every built gift is its own lazy chunk (gifts/registry.ts).
  const Body = GIFT_BODIES[gift.id];
  const body = Body ? (
    <ChunkBoundary compact>
    <Suspense
      fallback={
        <div className="gift__placeholder gift__placeholder--workshop">
          <WorkshopArt reduced={reduced} />
        </div>
      }
    >
      <Body gift={gift} realm={realm} reduced={reduced} onOpenGift={onOpenGift} onClose={onClose} onMoment={onMoment} />
    </Suspense>
    </ChunkBoundary>
  ) : gift.needsPersonalContent ? (
    <div className="gift__placeholder gift__placeholder--personal">
      <Feather size={34} aria-hidden="true" className="gift__ph-icon" />
      <p className="gift__ph-lead serif">{p.personal}</p>
      <p className="gift__ph-sub">{p.personalSub}</p>
    </div>
  ) : gift.kind === 'centrepiece' ? (
    <div className="gift__placeholder gift__placeholder--workshop">
      <WorkshopArt reduced={reduced} />
      <p className="gift__ph-lead serif">{p.centrepiece}</p>
      <p className="gift__ph-sub">{p.centrepieceSub}</p>
    </div>
  ) : (
    <div className="gift__placeholder gift__placeholder--card">
      <Icon size={34} aria-hidden="true" className="gift__ph-icon" />
      <p className="gift__ph-lead serif">{p.card}</p>
      <p className="gift__ph-sub">{p.cardSub}</p>
    </div>
  );

  return (
    <motion.div
      className="gift"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gift-title"
      aria-describedby="gift-tagline"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0.2 : 0.35 }}
      style={{ ['--realm' as string]: realm.colour, ['--realm-soft' as string]: realm.soft }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        ref={panel}
        className={`gift__panel${Body ? ' gift__panel--app' : ''}`}
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 48, scale: 0.98 }}
        animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
        exit={reduced ? { opacity: 0 } : { opacity: 0, y: 32, scale: 0.98 }}
        transition={{ duration: reduced ? 0.2 : 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="gift__top">
          <p className="gift__realm eyebrow">
            <Icon size={14} aria-hidden="true" /> {finale ? giftCopy.finaleEyebrow : realm.name}
          </p>
          {/* the finale keeps one back control only (below) */}
          {!finale && (
            <button ref={closeBtn} type="button" className="gift__x" onClick={onClose} aria-label={giftCopy.closeLabel}>
              <X size={22} />
            </button>
          )}
        </div>

        <h2 id="gift-title" className="gift__title serif">
          {gift.openTitle ?? gift.title}
        </h2>
        <p id="gift-tagline" className="gift__tagline">
          {gift.openTagline ?? gift.tagline}
        </p>
        {TEST_CLOCK_ENABLED && (
          <p className="gift__dev mono">
            DEV · {gift.kind} · effort {gift.effort} · {gift.status}
            {gift.needsPersonalContent ? ' · needs personal content' : ''}
          </p>
        )}

        <div className="gift__body" onPointerDownCapture={() => setTouched(true)} onKeyDownCapture={() => setTouched(true)}>
          {body}
        </div>

        <div className="gift__actions">
          <button type="button" className="btn btn--ghost gift__back" onClick={onClose}>
            {giftCopy.close}
          </button>
          {canContinue ? (
            <button type="button" className={`btn btn--gold gift__continue ${done ? 'is-ready' : ''}`} onClick={onContinue} aria-label={giftCopy.continueLabel}>
              {giftCopy.continue}
            </button>
          ) : (
            // Its place is kept from the start (invisible, same size): when it appears on her
            // first tap nothing moves – on a 360 px phone it wraps to a second row, and the
            // centred panel used to jump 20 px mid-tap, so that tap missed its button.
            onContinue && <span className="btn btn--gold gift__slot" aria-hidden="true" />
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

/** "Being crafted in the royal workshop": a crown on a cushion inside a turning ring of sparks. */
function WorkshopArt({ reduced }: { reduced: boolean }) {
  return (
    <svg className="gift__workshop" viewBox="-60 -60 120 120" aria-hidden="true">
      {/* CSS rotation: Framer 11 drops transforms on unmeasured SVG elements */}
      <circle className={reduced ? undefined : 'gift__ring'} r="50" fill="none" stroke="var(--realm)" strokeOpacity="0.45" strokeWidth="1.2" strokeDasharray="2 6" />
      <Glow r={44} colour="var(--realm)" strength={0.18} />
      {/* cushion */}
      <path d="M-30 20 Q0 34 30 20 Q34 12 28 8 Q0 18 -28 8 Q-34 12 -30 20 Z" fill="var(--realm-soft)" fillOpacity="0.55" />
      {/* crown */}
      <path d="M-22 8 L-26 -16 L-11 -4 L0 -22 L11 -4 L26 -16 L22 8 Z" fill="var(--realm)" fillOpacity="0.9" />
      <circle cx="0" cy="-25" r="3" fill="#fff" fillOpacity="0.9" />
      <circle cx="-26" cy="-19" r="2.2" fill="#fff" fillOpacity="0.8" />
      <circle cx="26" cy="-19" r="2.2" fill="#fff" fillOpacity="0.8" />
      {[
        [-40, -30],
        [38, -36],
        [42, 22],
        [-44, 26],
      ].map(([x, y], i) => (
        <motion.path
          key={i}
          d="M0 -5 L1.2 -1.2 L5 0 L1.2 1.2 L0 5 L-1.2 1.2 L-5 0 L-1.2 -1.2 Z"
          transform={`translate(${x} ${y})`}
          fill="var(--realm-soft)"
          animate={reduced ? undefined : { opacity: [0.2, 1, 0.2] }}
          transition={{ duration: 2.4, delay: i * 0.6, repeat: Infinity }}
        />
      ))}
    </svg>
  );
}
