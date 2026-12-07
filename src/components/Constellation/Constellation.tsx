import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { project25 } from '../../content/birthday';
import { FINALE_ID, GIFTS, LEGACY_GIFT_IDS, OUTER_REALMS, REALMS, effortSummary, giftById, giftCopy, giftsInRealm, realmById, type RealmId } from '../../content/gifts';
import { SKY_H, SKY_W, starPosition, toPercent } from '../../constellation/layout';
import { markVisited, migrateVisited } from '../../constellation/visited';
import {
  JOURNEY_EVENT,
  NUMERALS,
  complete,
  currentRealm,
  giftDone,
  giftUnlocked,
  journeyStore,
  markSeen,
  nextGift,
  pendingReveals,
  realmComplete,
  realmUnlocked,
  saveJourney,
  type Journey,
} from '../../constellation/journey';
import { DEFAULT_DRAGON_NAME, dragonStore, hatch } from '../../gifts/dragons/dragon';
import { TEST_CLOCK_ENABLED } from '../../utils/clock';
import { noteWhere, resumeTarget } from '../../utils/chunks';
import { RoyalName } from '../RoyalName/RoyalName';
import { GiftFrame } from './GiftFrame';
import { RealmPage } from './RealmPage';
import './Constellation.css';

const ALL_IDS = GIFTS.map((x) => x.id);

/** A star's four-point shape (centred on 0,0, radius 10). */
const SPARKLE = 'M0 -10 C1.2 -2.4 2.4 -1.2 10 0 C2.4 1.2 1.2 2.4 0 10 C-1.2 2.4 -2.4 1.2 -10 0 C-2.4 -1.2 -1.2 -2.4 0 -10 Z';

/** How long a newly woken star's reveal plays before its name settles. */
const REVEAL_MS = 2600;

type Layer = 'realm' | 'gift';

/** Leaving Design & Name always leaves a hatched, named dragon behind (later gifts use both). */
function ensureDragonNamed() {
  const d = dragonStore.load();
  if (d.hatched && d.name.trim()) return;
  dragonStore.save({ ...hatch(d), name: d.name.trim() || DEFAULT_DRAGON_NAME });
}

interface SkyProps {
  journey: Journey;
  /** Realm stars playing their wake-up reveal right now. */
  waking: readonly RealmId[];
  onOpen: (id: RealmId, el: HTMLElement) => void;
}

/**
 * The five stars. A star that is not yet reached shows only its numeral and
 * "Not yet…": its name is not in the markup at all, not even in a label.
 */
export function Sky({ journey, waking, onOpen }: SkyProps) {
  const centre = starPosition('finale');
  const current = currentRealm(journey);
  return (
    <>
      <svg className="cst__lines" viewBox={`0 0 ${SKY_W} ${SKY_H}`} aria-hidden="true">
        {OUTER_REALMS.map((r) => {
          const p = starPosition(r.id);
          const warm = realmComplete(journey, r.id);
          const open = realmUnlocked(journey, r.id);
          return (
            <line
              key={r.id}
              x1={p.x}
              y1={p.y}
              x2={centre.x}
              y2={centre.y}
              stroke={open ? r.colour : '#8ea3bf'}
              strokeOpacity={warm ? 0.6 : open ? 0.3 : 0.14}
              strokeWidth={warm ? 1.4 : 1}
              vectorEffect="non-scaling-stroke"
              strokeDasharray={warm ? undefined : '3 5'}
            />
          );
        })}
      </svg>

      {REALMS.map((r, idx) => {
        const numeral = NUMERALS[idx];
        const finale = r.id === 'finale';
        const style = { ...toPercent(starPosition(r.id)), ['--realm' as string]: r.colour, ['--realm-soft' as string]: r.soft };
        const core = (
          <svg className="cst-star__core" viewBox="-14 -14 28 28" aria-hidden="true">
            <circle r="13" fill="none" stroke="var(--realm)" strokeOpacity="0.35" strokeWidth="0.5" />
            <path d={SPARKLE} transform="scale(1.25)" />
            <path d={SPARKLE} transform="rotate(45) scale(0.55)" opacity="0.7" />
          </svg>
        );
        if (!realmUnlocked(journey, r.id)) {
          // Veiled: numeral + "Not yet…" only. Never the realm's name.
          return (
            <div key={r.id} className={`cst-star is-sleeping ${finale ? 'cst-star--finale' : ''}`} style={style} role="img" aria-label={giftCopy.sleeping(numeral)} data-star={numeral}>
              <span className="cst-star__glow" aria-hidden="true" />
              {core}
              <span className="cst-star__label cst-star__numeral serif" aria-hidden="true">
                {numeral}
              </span>
              <span className="cst-star__count mono" aria-hidden="true">
                {giftCopy.notYet}
              </span>
            </div>
          );
        }
        const gifts = giftsInRealm(r.id);
        const done = gifts.filter((x) => giftDone(journey, x.id)).length;
        const warm = realmComplete(journey, r.id);
        const next = current === r.id;
        const wake = waking.includes(r.id);
        return (
          <button
            key={r.id}
            type="button"
            className={`cst-star ${warm ? 'is-warm' : ''} ${next ? 'is-next' : ''} ${wake ? 'is-waking' : ''} ${finale ? 'cst-star--finale' : ''}`}
            style={style}
            onClick={(e) => onOpen(r.id, e.currentTarget)}
            aria-label={`Star ${numeral}: ${r.name}. ${finale ? r.line : giftCopy.someVisited(done, gifts.length)}.`}
            data-star={numeral}
          >
            <span className="cst-star__glow" aria-hidden="true" />
            {wake && <span className="cst-star__burst" aria-hidden="true" />}
            {core}
            <span className="cst-star__label serif" aria-hidden="true">
              {r.name}
            </span>
            {!finale && (
              <span className="cst-star__count mono" aria-hidden="true">
                {done}/{gifts.length}
              </span>
            )}
          </button>
        );
      })}
    </>
  );
}

/**
 * THE JOURNEY – its own full screen, reached through the opened 25th Chamber
 * from 18 December 2026 (and directly on return visits). Five stars opened in
 * order; a realm star opens its page (its gifts as cards, also in order); a
 * gift opens in the GiftFrame, which offers "Continue ✨" to the next step.
 * Finishing a realm returns her to the stars, where the next one wakes.
 */
export default function Constellation({ onRelive }: { onRelive?: () => void }) {
  const reduced = !!useReducedMotion();
  const [journey, setJourneyState] = useState<Journey>(() => journeyStore.load());
  const jRef = useRef(journey);
  jRef.current = journey;
  const [waking, setWaking] = useState<RealmId[]>([]);
  const [realmId, setRealmId] = useState<RealmId | null>(null);
  const [giftId, setGiftId] = useState<string | null>(null);
  /** The layers pushed onto the history, so the back gesture closes them one at a time. */
  const stack = useRef<Layer[]>([]);
  const skipPops = useRef(0);
  const starTrigger = useRef<HTMLElement | null>(null);
  const cardTrigger = useRef<HTMLElement | null>(null);
  const giftRef = useRef<string | null>(null);
  giftRef.current = giftId;
  const [announce, setAnnounce] = useState('');

  useEffect(() => {
    migrateVisited(LEGACY_GIFT_IDS, ALL_IDS);
  }, []);

  const setJourney = useCallback((next: Journey) => {
    if (next === jRef.current) return;
    jRef.current = next;
    setJourneyState(next);
    saveJourney(next);
  }, []);

  // The owner's "unlock all" and "Lock again" live outside this screen.
  useEffect(() => {
    const sync = () => {
      const j = journeyStore.load();
      jRef.current = j;
      setJourneyState(j);
    };
    window.addEventListener(JOURNEY_EVENT, sync);
    return () => window.removeEventListener(JOURNEY_EVENT, sync);
  }, []);

  // Back on the stars with a newly opened star: it wakes, and its name appears for the first time.
  useEffect(() => {
    if (realmId || giftId) return;
    const pending = pendingReveals(journey);
    if (!pending.length) return;
    setWaking(pending);
    const named = pending.map((r) => realmById(r).name).join(', ');
    setAnnounce(giftCopy.revealed(named));
    const t = window.setTimeout(
      () => {
        setWaking([]);
        setJourney(markSeen(jRef.current, pending));
      },
      reduced ? 600 : REVEAL_MS,
    );
    return () => window.clearTimeout(t);
  }, [journey, realmId, giftId, reduced, setJourney]);

  const push = (layer: Layer) => {
    try {
      window.history.pushState({ prism: layer }, '');
      stack.current.push(layer);
    } catch {
      /* no history: close buttons still work */
    }
  };

  const openRealm = (id: RealmId, el: HTMLElement) => {
    if (!realmUnlocked(jRef.current, id)) return;
    starTrigger.current = el;
    if (id === 'finale') {
      cardTrigger.current = el;
      setGiftId(FINALE_ID);
      markVisited(FINALE_ID);
      // Reaching the last star is its moment.
      setJourney(complete(jRef.current, FINALE_ID));
      push('gift');
      return;
    }
    setRealmId(id);
    push('realm');
  };

  const openGift = (id: string, el: HTMLElement) => {
    if (!giftUnlocked(jRef.current, id)) return;
    cardTrigger.current = el;
    setGiftId(id);
    markVisited(id);
    push('gift');
  };

  // Back from an automatic reload (a chunk from an older deploy): reopen where she was – only what is open to her.
  useEffect(() => {
    const t = resumeTarget();
    if (!t) return;
    const j = jRef.current;
    const realm = REALMS.find((r) => r.id === t.realm);
    if (realm && realm.id !== 'finale' && realmUnlocked(j, realm.id)) {
      setRealmId(realm.id);
      push('realm');
      const g = t.gift ? giftById(t.gift) : undefined;
      if (g && g.realm === realm.id && giftUnlocked(j, g.id)) {
        setGiftId(g.id);
        push('gift');
      }
    } else if (t.gift === FINALE_ID && realmUnlocked(j, 'finale')) {
      setGiftId(FINALE_ID);
      push('gift');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Where she is, in case a chunk from an older deploy makes the page reload itself.
  useEffect(() => {
    noteWhere({ stage: 'constellation', realm: realmId, gift: giftId });
  }, [realmId, giftId]);

  /** Close every layer at once (one history step back per layer). */
  const closeAll = useCallback(() => {
    const n = stack.current.length;
    stack.current = [];
    setGiftId(null);
    setRealmId(null);
    if (n) {
      skipPops.current += 1;
      window.history.go(-n);
    }
  }, []);

  /** A gift's main moment happened: the next step opens. */
  const moment = useCallback(
    (id: string) => {
      setJourney(complete(jRef.current, id));
    },
    [setJourney],
  );

  /** One gift opens another in place (keeps the same back-gesture entry). Only ever forwards by one, or back. */
  const switchTo = useCallback(
    (id: string) => {
      if (!giftById(id)) return;
      let j = jRef.current;
      const cur = giftRef.current;
      if (cur === 'design-dragon' && id !== cur) ensureDragonNamed();
      if (cur && !giftUnlocked(j, id) && nextGift(cur) === id) j = complete(j, cur);
      if (!giftUnlocked(j, id)) return;
      setJourney(j);
      setGiftId(id);
      markVisited(id);
    },
    [setJourney],
  );

  /** "Continue ✨": this gift counts as done; on to the next gift, or back to the stars when the realm is complete. */
  const continueFrom = useCallback(
    (id: string) => {
      if (id === 'design-dragon') ensureDragonNamed();
      setJourney(complete(jRef.current, id));
      const nx = nextGift(id);
      const here = giftById(id);
      const there = nx ? giftById(nx) : undefined;
      if (here && there && there.realm === here.realm) {
        setGiftId(nx);
        markVisited(nx!);
      } else {
        closeAll();
      }
    },
    [closeAll, setJourney],
  );

  /** Close the top layer (gift, else realm) without touching the history. */
  const giftOpen = useRef(false);
  giftOpen.current = !!giftId;
  const dropTop = useCallback(() => {
    if (giftOpen.current) setGiftId(null);
    else setRealmId(null);
  }, []);

  const closeTop = useCallback((layer: Layer) => {
    if (stack.current[stack.current.length - 1] === layer) window.history.back(); // → popstate → dropTop
    else if (layer === 'gift') setGiftId(null);
    else setRealmId(null);
  }, []);

  useEffect(() => {
    const onPop = () => {
      if (skipPops.current > 0) {
        skipPops.current -= 1;
        return;
      }
      stack.current.pop();
      dropTop();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [dropTop]);

  const gift = giftId ? (giftById(giftId) ?? null) : null;
  const realm = realmId ? realmById(realmId) : null;
  const up = (delay: number) =>
    reduced
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { delay: delay * 0.3, duration: 0.6 } }
      : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.9, ease: [0.16, 1, 0.3, 1] } };

  return (
    <main className="section cst" aria-labelledby="cst-title" id="constellation">
      <header className="cst__head">
        {project25.unlocked.lines.slice(1).map((line, i) => (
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
            DEV · {effortSummary()} · {journey.done.length} done{journey.all ? ' · all unlocked' : ''}
          </p>
        )}
      </header>

      <motion.div className="cst__sky" {...up(2)} role="group" aria-label={giftCopy.skyLabel}>
        <Sky journey={journey} waking={waking} onOpen={openRealm} />
      </motion.div>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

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
              <RealmPage key={realm.id} realm={realm} journey={journey} reduced={reduced} covered={!!gift} onOpenGift={openGift} onClose={() => closeTop('realm')} />
            )}
          </AnimatePresence>
          <AnimatePresence onExitComplete={() => (realm ? cardTrigger.current : starTrigger.current)?.focus({ preventScroll: true })}>
            {gift && (
              <GiftFrame
                key={gift.id}
                gift={gift}
                realm={realmById(gift.realm)}
                onClose={() => closeTop('gift')}
                onOpenGift={switchTo}
                reduced={reduced}
                done={giftDone(journey, gift.id)}
                onMoment={() => moment(gift.id)}
                onContinue={gift.id === FINALE_ID ? undefined : () => continueFrom(gift.id)}
              />
            )}
          </AnimatePresence>
        </>,
        document.body,
      )}
    </main>
  );
}
