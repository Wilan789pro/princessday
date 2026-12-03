import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { project25 } from '../../content/birthday';
import { FINALE_ID, GIFTS, REALMS, effortSummary, giftById, giftCopy, giftsInRealm, realmById, type Gift } from '../../content/gifts';
import { CLUSTERS, SKY_H, SKY_W, starPosition, toPercent } from '../../constellation/layout';
import { loadVisited, markVisited } from '../../constellation/visited';
import { TEST_CLOCK_ENABLED } from '../../utils/clock';
import { RoyalName } from '../RoyalName/RoyalName';
import { GiftFrame } from './GiftFrame';
import './Constellation.css';

const ALL_IDS = GIFTS.map((x) => x.id);

/** Her named dragon resting by the Dragon cluster (#19) – its own small lazy chunk. */
const DragonPerch = lazy(() => import('../../gifts/dragons/DragonPerch'));

/** Index of each gift inside its realm (0–4), used for its place in the cluster. */
const INDEX_IN_REALM = new Map(REALMS.flatMap((r) => giftsInRealm(r.id).map((x, i) => [x.id, i] as const)));

/**
 * THE CONSTELLATION OF 25 – its own full screen, reached through the opened
 * 25th Chamber from 18 December 2026 (and directly on return visits). Every star opens from the first moment: no locks, no
 * order. A visited star glows warmer. Loaded as its own chunk.
 */
export default function Constellation({ onRelive }: { onRelive?: () => void }) {
  const reduced = !!useReducedMotion();
  const [visited, setVisited] = useState<string[]>(() => loadVisited(undefined, ALL_IDS));
  const [openId, setOpenId] = useState<string | null>(null);
  const [perchKey, setPerchKey] = useState(0);
  const trigger = useRef<HTMLElement | null>(null);
  const pushed = useRef(false);

  const finishClose = useCallback(() => {
    pushed.current = false;
    setOpenId(null);
    setPerchKey((n) => n + 1); // a gift may have named her dragon
  }, []);

  const open = (gift: Gift, el: HTMLElement) => {
    trigger.current = el;
    setOpenId(gift.id);
    setVisited(markVisited(gift.id));
    // The browser back gesture closes the gift instead of leaving the site.
    try {
      window.history.pushState({ prismGift: gift.id }, '');
      pushed.current = true;
    } catch {
      pushed.current = false;
    }
  };

  /** One gift opens another in place (keeps the same back-gesture entry). */
  const switchTo = useCallback((id: string) => {
    if (!giftById(id)) return;
    setOpenId(id);
    setVisited(markVisited(id));
  }, []);

  const close = useCallback(() => {
    if (pushed.current) window.history.back(); // → popstate → finishClose
    else finishClose();
  }, [finishClose]);

  useEffect(() => {
    const onPop = () => finishClose();
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [finishClose]);

  const restoreFocus = useCallback(() => {
    trigger.current?.focus({ preventScroll: true });
  }, []);

  const gift = openId ? giftById(openId) ?? null : null;
  const up = (delay: number) =>
    reduced
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { delay: delay * 0.3, duration: 0.6 } }
      : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.9, ease: [0.16, 1, 0.3, 1] } };

  const lines = useMemo(
    () =>
      REALMS.map((r) => {
        const pts = giftsInRealm(r.id).map((_, i) => starPosition(r.id, i));
        // The starlight cluster connects its four stars to the final star; others are a path.
        const segs =
          r.id === 'starlight'
            ? pts.slice(0, 4).map((p) => [p, pts[4]] as const)
            : pts.slice(1).map((p, i) => [pts[i], p] as const);
        return { realm: r, segs };
      }),
    [],
  );

  return (
    <main className="section cst" aria-labelledby="cst-title" id="constellation">
      <header className="cst__head">
        {project25.unlocked.lines.map((line, i) => (
          <motion.p key={line} className={`cst__line mono cst__line--${i}`} {...up(0.2 + i * 0.35)}>
            {line}
          </motion.p>
        ))}
        <motion.h2 id="cst-title" className="cst__title serif" {...up(1.3)}>
          <span className="text-gold">{project25.unlocked.headlineStart}</span> <RoyalName textClass="text-gold" />
          <span className="text-gold">{project25.unlocked.headlineEnd}</span>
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

      <motion.div className="cst__sky" {...up(2)} role="group" aria-label="The constellation of 25 gifts">
        <svg className="cst__lines" viewBox={`0 0 ${SKY_W} ${SKY_H}`} aria-hidden="true">
          {lines.map(({ realm, segs }) =>
            segs.map(([a, b], i) => (
              <line
                key={`${realm.id}-${i}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={realm.colour}
                strokeOpacity={0.28}
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
                strokeDasharray={realm.id === 'starlight' ? '3 4' : undefined}
              />
            )),
          )}
        </svg>

        {REALMS.map((r) => (
          <p key={r.id} className="cst__realm-label" style={{ ...toPercent(CLUSTERS[r.id].label), color: r.colour }} aria-hidden="true">
            {r.name}
          </p>
        ))}

        <Suspense fallback={null}>
          <DragonPerch key={perchKey} reduced={reduced} />
        </Suspense>

        {GIFTS.map((x) => {
          const isVisited = visited.includes(x.id);
          const finale = x.id === FINALE_ID;
          const realm = realmById(x.realm);
          return (
            <button
              key={x.id}
              type="button"
              className={`cst-star ${isVisited ? 'is-visited' : ''} ${finale ? 'cst-star--finale' : ''}`}
              style={{ ...toPercent(starPosition(x.realm, INDEX_IN_REALM.get(x.id) ?? 0)), ['--realm' as string]: realm.colour }}
              onClick={(e) => open(x, e.currentTarget)}
              aria-label={`Gift ${x.number}: ${x.title}. ${realm.name}. ${isVisited ? giftCopy.visited : giftCopy.notVisited}.`}
            >
              <span className="cst-star__halo" aria-hidden="true" />
              <svg className="cst-star__core" viewBox="-10 -10 20 20" aria-hidden="true">
                <path d="M0 -10 C1.2 -2.4 2.4 -1.2 10 0 C2.4 1.2 1.2 2.4 0 10 C-1.2 2.4 -2.4 1.2 -10 0 C-2.4 -1.2 -1.2 -2.4 0 -10 Z" />
              </svg>
              {TEST_CLOCK_ENABLED && (
                <span className="cst-star__dev mono" aria-hidden="true">
                  {x.number}·{x.effort}
                </span>
              )}
            </button>
          );
        })}
      </motion.div>

      <motion.div className="cst__chart" {...up(2.3)}>
        <h3 className="cst__chart-title eyebrow">{giftCopy.indexTitle}</h3>
        {REALMS.map((r) => (
          <section key={r.id} className="cst-realm" style={{ ['--realm' as string]: r.colour, ['--realm-soft' as string]: r.soft }} aria-labelledby={`cst-realm-${r.id}`}>
            <h4 id={`cst-realm-${r.id}`} className="cst-realm__name serif">
              {r.name}
            </h4>
            <ul className="cst-realm__list" role="list">
              {giftsInRealm(r.id).map((x) => {
                const isVisited = visited.includes(x.id);
                return (
                  <li key={x.id}>
                    <button type="button" className={`cst-card ${isVisited ? 'is-visited' : ''}`} onClick={(e) => open(x, e.currentTarget)}>
                      <span className="cst-card__num mono" aria-hidden="true">
                        {x.number}
                      </span>
                      <span className="cst-card__body">
                        <span className="cst-card__title">{x.title}</span>
                        <span className="cst-card__tagline">{x.tagline}</span>
                        {TEST_CLOCK_ENABLED && (
                          <span className="cst-card__dev mono">
                            {x.kind} · {x.effort} · {x.status}
                            {x.needsPersonalContent ? ' · needs words' : ''}
                          </span>
                        )}
                      </span>
                      <span className="sr-only">{isVisited ? giftCopy.visited : giftCopy.notVisited}</span>
                      <span className={`cst-card__dot ${isVisited ? 'is-on' : ''}`} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </motion.div>

      {onRelive && (
        <p className="cst__relive">
          <button type="button" className="cst__relive-btn" onClick={onRelive}>
            {giftCopy.relive}
          </button>
        </p>
      )}

      {/* Rendered into <body>: the app shell is its own stacking context, and the
          frame must cover the sound toggle and brand mark. */}
      {createPortal(
        <AnimatePresence onExitComplete={restoreFocus}>
          {gift && <GiftFrame key={gift.id} gift={gift} realm={realmById(gift.realm)} onClose={close} onOpenGift={switchTo} reduced={reduced} />}
        </AnimatePresence>,
        document.body,
      )}
    </main>
  );
}
