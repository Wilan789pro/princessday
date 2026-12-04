import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { project25 } from '../../content/birthday';
import { FINALE_ID, GIFTS, LEGACY_GIFT_IDS, OUTER_REALMS, REALMS, effortSummary, giftById, giftCopy, giftsInRealm, realmById, type RealmId } from '../../content/gifts';
import { SKY_H, SKY_W, starPosition, toPercent } from '../../constellation/layout';
import { markVisited, migrateVisited } from '../../constellation/visited';
import { TEST_CLOCK_ENABLED } from '../../utils/clock';
import { RoyalName } from '../RoyalName/RoyalName';
import { GiftFrame } from './GiftFrame';
import { RealmPage } from './RealmPage';
import './Constellation.css';

const ALL_IDS = GIFTS.map((x) => x.id);

/** A star's four-point shape (centred on 0,0, radius 10). */
const SPARKLE = 'M0 -10 C1.2 -2.4 2.4 -1.2 10 0 C2.4 1.2 1.2 2.4 0 10 C-1.2 2.4 -2.4 1.2 -10 0 C-2.4 -1.2 -1.2 -2.4 0 -10 Z';

type Layer = 'realm' | 'gift';

/**
 * FIVE STARS – its own full screen, reached through the opened 25th Chamber
 * from 18 December 2026 (and directly on return visits). Four realm stars
 * around THE 25th STAR; a realm star opens its page (a scene with its gifts as
 * cards); a gift opens in the GiftFrame. No locks, no order. A realm glows
 * warmer once any of its gifts was opened. Loaded as its own chunk.
 */
export default function Constellation({ onRelive }: { onRelive?: () => void }) {
  const reduced = !!useReducedMotion();
  const [visited, setVisited] = useState<string[]>(() => migrateVisited(LEGACY_GIFT_IDS, ALL_IDS));
  const [realmId, setRealmId] = useState<RealmId | null>(null);
  const [giftId, setGiftId] = useState<string | null>(null);
  /** The layers pushed onto the history, so the back gesture closes them one at a time. */
  const stack = useRef<Layer[]>([]);
  const starTrigger = useRef<HTMLElement | null>(null);
  const cardTrigger = useRef<HTMLElement | null>(null);

  const push = (layer: Layer) => {
    try {
      window.history.pushState({ prism: layer }, '');
      stack.current.push(layer);
    } catch {
      /* no history: close buttons still work */
    }
  };

  const openRealm = (id: RealmId, el: HTMLElement) => {
    starTrigger.current = el;
    if (id === 'finale') {
      cardTrigger.current = el;
      setGiftId(FINALE_ID);
      setVisited(markVisited(FINALE_ID));
      push('gift');
      return;
    }
    setRealmId(id);
    push('realm');
  };

  const openGift = (id: string, el: HTMLElement) => {
    cardTrigger.current = el;
    setGiftId(id);
    setVisited(markVisited(id));
    push('gift');
  };

  /** One gift opens another in place (keeps the same back-gesture entry). */
  const switchTo = useCallback((id: string) => {
    if (!giftById(id)) return;
    setGiftId(id);
    setVisited(markVisited(id));
  }, []);

  /** Close the top layer (gift, else realm) without touching the history. */
  const giftOpen = useRef(false);
  giftOpen.current = !!giftId;
  const dropTop = useCallback(() => {
    if (giftOpen.current) setGiftId(null);
    else setRealmId(null);
  }, []);

  const closeTop = useCallback(
    (layer: Layer) => {
      if (stack.current[stack.current.length - 1] === layer) window.history.back(); // → popstate → dropTop
      else if (layer === 'gift') setGiftId(null);
      else setRealmId(null);
    },
    [],
  );

  useEffect(() => {
    const onPop = () => {
      stack.current.pop();
      dropTop();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [dropTop]);

  const gift = giftId ? giftById(giftId) ?? null : null;
  const realm = realmId ? realmById(realmId) : null;
  const up = (delay: number) =>
    reduced
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { delay: delay * 0.3, duration: 0.6 } }
      : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.9, ease: [0.16, 1, 0.3, 1] } };

  const centre = starPosition('finale');

  return (
    <main className="section cst" aria-labelledby="cst-title" id="constellation">
      <header className="cst__head">
        {project25.unlocked.lines.map((line, i) => (
          <motion.p key={line} className={`cst__line mono cst__line--${i}`} {...up(0.2 + i * 0.35)}>
            {line}
          </motion.p>
        ))}
        <motion.h2 id="cst-title" className="cst__title serif" {...up(1.3)}>
          <span className="cst__gold">{project25.unlocked.headlineStart}</span> <RoyalName textClass="cst__gold" />
          <span className="cst__gold">{project25.unlocked.headlineEnd}</span>
        </motion.h2>
        <motion.p className="cst__intro" {...up(1.7)}>
          {giftCopy.intro}
        </motion.p>
        {TEST_CLOCK_ENABLED && (
          <p className="cst__dev mono" data-testid="cst-dev-summary">
            DEV · {effortSummary()} · {visited.length} visited
          </p>
        )}
      </header>

      <motion.div className="cst__sky" {...up(2)} role="group" aria-label={giftCopy.skyLabel}>
        <svg className="cst__lines" viewBox={`0 0 ${SKY_W} ${SKY_H}`} aria-hidden="true">
          {OUTER_REALMS.map((r) => {
            const p = starPosition(r.id);
            const warm = giftsInRealm(r.id).some((x) => visited.includes(x.id));
            return (
              <line
                key={r.id}
                x1={p.x}
                y1={p.y}
                x2={centre.x}
                y2={centre.y}
                stroke={r.colour}
                strokeOpacity={warm ? 0.6 : 0.26}
                strokeWidth={warm ? 1.4 : 1}
                vectorEffect="non-scaling-stroke"
                strokeDasharray={warm ? undefined : '3 5'}
              />
            );
          })}
        </svg>

        {REALMS.map((r) => {
          const gifts = giftsInRealm(r.id);
          const opened = gifts.filter((x) => visited.includes(x.id)).length;
          const warm = opened > 0;
          const finale = r.id === 'finale';
          return (
            <button
              key={r.id}
              type="button"
              className={`cst-star ${warm ? 'is-warm' : ''} ${finale ? 'cst-star--finale' : ''}`}
              style={{ ...toPercent(starPosition(r.id)), ['--realm' as string]: r.colour, ['--realm-soft' as string]: r.soft }}
              onClick={(e) => openRealm(r.id, e.currentTarget)}
              aria-label={`${r.name}. ${finale ? r.line : `${gifts.length} gifts. ${giftCopy.someVisited(opened, gifts.length)}.`}`}
            >
              <span className="cst-star__glow" aria-hidden="true" />
              <svg className="cst-star__core" viewBox="-14 -14 28 28" aria-hidden="true">
                <circle r="13" fill="none" stroke="var(--realm)" strokeOpacity="0.35" strokeWidth="0.5" />
                <path d={SPARKLE} transform="scale(1.25)" />
                <path d={SPARKLE} transform="rotate(45) scale(0.55)" opacity="0.7" />
              </svg>
              <span className="cst-star__label serif" aria-hidden="true">
                {r.name}
              </span>
              {!finale && (
                <span className="cst-star__count mono" aria-hidden="true">
                  {opened}/{gifts.length}
                </span>
              )}
            </button>
          );
        })}
      </motion.div>

      {onRelive && (
        <p className="cst__relive">
          <button type="button" className="cst__relive-btn" onClick={onRelive}>
            {giftCopy.relive}
          </button>
        </p>
      )}

      {/* Rendered into <body>: the app shell is its own stacking context, and the
          layers must cover the sound toggle and brand mark. */}
      {createPortal(
        <>
          <AnimatePresence onExitComplete={() => starTrigger.current?.focus({ preventScroll: true })}>
            {realm && (
              <RealmPage
                key={realm.id}
                realm={realm}
                visited={visited}
                reduced={reduced}
                covered={!!gift}
                onOpenGift={openGift}
                onClose={() => closeTop('realm')}
              />
            )}
          </AnimatePresence>
          <AnimatePresence onExitComplete={() => (realm ? cardTrigger.current : starTrigger.current)?.focus({ preventScroll: true })}>
            {gift && <GiftFrame key={gift.id} gift={gift} realm={realmById(gift.realm)} onClose={() => closeTop('gift')} onOpenGift={switchTo} reduced={reduced} />}
          </AnimatePresence>
        </>,
        document.body,
      )}
    </main>
  );
}
