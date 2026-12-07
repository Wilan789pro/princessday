import { AnimatePresence, motion, type MotionProps } from 'framer-motion';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { audio } from './audio/AudioEngine';
import { useSound } from './audio/SoundContext';
import { Arrival } from './components/Arrival/Arrival';
import { DevPanel } from './components/Chrome/DevPanel';
import { SoundToggle } from './components/Chrome/SoundToggle';
import { DateReveal } from './components/DateReveal/DateReveal';
import { IntroClock } from './components/IntroClock/IntroClock';
import { OneMoreThing } from './components/OneMoreThing/OneMoreThing';
import { PrincessDay } from './components/PrincessDay/PrincessDay';
import { Project25 } from './components/Project25/Project25';
import { ResetExperience } from './components/ResetExperience/ResetExperience';
import { Starfield, type StarMode } from './components/Starfield/Starfield';
import { TimeRewind } from './components/TimeRewind/TimeRewind';
import { TEST_CLOCK_ENABLED, now, syncWithServer } from './utils/clock';
import { constellationOpen, constellationUnlocked } from './utils/constellationGate';
import { clearOwnerKey, ownerKeyActive, ownerUnlockAll, setOwnerUnlockAll } from './utils/ownerKey';
import { BIRTHDAY_MS } from './utils/dates';
import { chooseEntrance } from './utils/cinematic';
import { wantsReset } from './utils/experienceState';
import { REACHED_KEY, currentLanding, markConstellationSeen } from './utils/landing';
import { avatarPreviewRequested } from './utils/devPreview';
import { ChunkBoundary, lazy, noteStage, setResumeTarget, takeResume } from './utils/chunks';

/** THE CONSTELLATION OF 25: its own chunk, downloaded only from 18 December. */
const Constellation = lazy(() => import('./components/Constellation/Constellation'));

/**
 * DEVELOPMENT ONLY: the avatar likeness preview (`?avatar`). In a production
 * build TEST_CLOCK_ENABLED is false, this is null and the page is not even bundled.
 */
const AvatarPreview = TEST_CLOCK_ENABLED ? lazy(() => import('./components/Avatar/AvatarPreview')) : null;

const STAGES = ['intro', 'rewind', 'arrival', 'princess', 'oneMore', 'dates', 'project25', 'constellation'] as const;
type Stage = (typeof STAGES)[number];

/**
 * Before the birthday every visit starts with the intro. From the birthday on,
 * a returning visitor lands on THE 25th STAR or the Constellation (utils/landing.ts).
 * `?stage=` is a development shortcut only, and can never open the Constellation early.
 */
function initialStage(): Stage {
  // Back from an automatic reload (a chunk from an older deploy): straight back to the stars –
  // only if they are open to her, exactly as before.
  const resume = takeResume();
  if (resume && constellationOpen(now(), ownerKeyActive())) {
    setResumeTarget(resume);
    return 'constellation';
  }
  if (TEST_CLOCK_ENABLED) {
    const s = new URLSearchParams(window.location.search).get('stage');
    if (s === 'constellation') return constellationOpen(now(), ownerKeyActive()) ? 'constellation' : 'intro';
    if (STAGES.includes(s as Stage)) return s as Stage;
  }
  return currentLanding(now());
}

function hasReached25(): boolean {
  try {
    return localStorage.getItem(REACHED_KEY) === '1';
  } catch {
    return false;
  }
}

/** Scene wrappers: most stages cross-fade; rewind → arrival cuts on the white flash. */
const sceneMotion: Record<Stage, Pick<MotionProps, 'initial' | 'animate' | 'exit'>> = {
  intro: { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0.6 } } },
  rewind: { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 1, transition: { duration: 0 } } },
  arrival: { initial: { opacity: 1 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0.7 } } },
  princess: { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 1.2 } } },
  oneMore: { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0.9 } } },
  // The dates end on a single point of light in an already-dark sky, which THE
  // 25th STAR picks up at the same spot: cut instantly, no fade, no blank frame.
  dates: { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 1, transition: { duration: 0 } } },
  project25: { initial: { opacity: 1 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 1.2 } } },
  constellation: { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 1.2 } }, exit: { opacity: 0, transition: { duration: 0.6 } } },
};

export default function App() {
  const [stage, setStage] = useState<Stage>(initialStage);
  /** The Constellation lives in the golden sky the opened chamber left behind. */
  const [gold, setGold] = useState(() => stage === 'constellation');
  const landedDirectly = useRef(stage !== 'intro');
  /** The owner key is on this device (hidden mark at the chamber door). */
  const [owner, setOwner] = useState(ownerKeyActive);
  /** Owner testing: every star and gift open at once (stored in the journey). */
  const [unlockAll, setUnlockAll] = useState(ownerUnlockAll);
  const [starsDimmed, setStarsDimmed] = useState(false);
  /** RESET ENTIRE EXPERIENCE: opened only by visiting the site with ?reset. */
  const [resetOpen, setResetOpen] = useState(() => wantsReset(window.location.search));
  /** Presentation only: whether THE 25th STAR plays its one-time entrance. */
  const [starEntrance, setStarEntrance] = useState<'cinematic' | 'none'>(() => chooseEntrance());
  const { enabled } = useSound();

  useEffect(() => {
    void syncWithServer();
  }, []);

  const closeReset = useCallback(() => {
    // Cancelled: drop ?reset from the address and carry on as normal.
    const url = new URL(window.location.href);
    url.searchParams.delete('reset');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    setResetOpen(false);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (stage === 'project25') {
      try {
        localStorage.setItem(REACHED_KEY, '1');
      } catch {
        /* ignore */
      }
    }
    noteStage(stage === 'constellation');
    // Only the real birthday remembers the Constellation – never the owner key before it.
    if (stage === 'constellation' && constellationUnlocked(now())) markConstellationSeen();
  }, [stage]);

  useEffect(() => {
    document.documentElement.dataset.theme = gold ? 'gold' : 'sapphire';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', gold ? '#0f1424' : '#071426');
  }, [gold]);

  // Pause sound while the phone is locked / tab hidden.
  useEffect(() => {
    const onVis = () => audio.setEnabled(document.hidden ? false : enabled);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [enabled]);

  const startAudio = useCallback(() => {
    audio.init();
    if (enabled) audio.startAmbient();
  }, [enabled]);

  // A visit that skips the intro has no "Begin" tap: wake the audio on her first touch instead.
  useEffect(() => {
    if (!landedDirectly.current) return;
    landedDirectly.current = false;
    const wake = () => startAudio();
    window.addEventListener('pointerdown', wake, { once: true });
    return () => window.removeEventListener('pointerdown', wake);
  }, [startAudio]);

  /** The opened chamber hands over to the Constellation – only ever from the birthday on. */
  const enterConstellation = useCallback(() => {
    if (constellationOpen(now(), ownerKeyActive())) {
      setGold(true);
      setStage('constellation');
    }
  }, []);

  /** "Lock again": forget the owner key (and stars visited while testing) and start over. */
  const lockAgain = useCallback(() => {
    if (!window.confirm('Lock the chamber again on this device?')) return;
    clearOwnerKey();
    setOwner(false);
    setUnlockAll(false);
    setGold(false);
    setStarsDimmed(false);
    setStage('intro');
  }, []);

  /** "Relive the journey": the whole story again, from the very first screen. */
  const relive = useCallback(() => {
    setGold(false);
    setStarsDimmed(false);
    setStage('intro');
  }, []);

  const begin = () => {
    startAudio();
    setStage('rewind');
  };

  const goToStar = useCallback(() => {
    setStarEntrance(chooseEntrance());
    setStage('project25');
  }, []);

  const skip = () => {
    startAudio();
    goToStar();
  };

  const canSkip = hasReached25() || now() >= BIRTHDAY_MS;
  const starMode: StarMode = stage === 'rewind' ? 'warp' : gold ? 'gold' : 'drift';

  const m = sceneMotion[stage];

  if (AvatarPreview && avatarPreviewRequested(window.location.search)) {
    return (
      <Suspense fallback={<p className="scene-loading mono">Loading the avatar preview…</p>}>
        <AvatarPreview />
      </Suspense>
    );
  }

  return (
    <>
      <Starfield mode={starMode} dimmed={starsDimmed && (stage === 'dates' || stage === 'project25')} />
      {/* the constellation scrolls: a soft band keeps the brand mark and sound toggle off the text */}
      {stage === 'constellation' && <div className="chrome-band" aria-hidden="true" />}
      <SoundToggle />
      <span className="brand-mark" aria-hidden="true">
        PRISM
      </span>

      <div className="app">
        <AnimatePresence mode="wait">
          <motion.div key={stage} initial={m.initial} animate={m.animate} exit={m.exit} transition={{ duration: 0.8 }}>
            {stage === 'intro' && <IntroClock onBegin={begin} onSkip={canSkip ? skip : undefined} />}
            {stage === 'rewind' && <TimeRewind onComplete={() => setStage('arrival')} />}
            {stage === 'arrival' && <Arrival onContinue={() => setStage('princess')} />}
            {stage === 'princess' && <PrincessDay onComplete={() => setStage('oneMore')} />}
            {stage === 'oneMore' && <OneMoreThing onContinue={() => setStage('dates')} />}
            {stage === 'dates' && <DateReveal onOutro={() => setStarsDimmed(true)} onContinue={goToStar} />}
            {stage === 'project25' && (
              <Project25 onGold={setGold} entrance={starEntrance} onSettled={() => setStarsDimmed(false)} onOpened={enterConstellation} onOwnerKey={() => setOwner(true)} />
            )}
            {stage === 'constellation' && constellationOpen(now(), ownerKeyActive()) && (
              <ChunkBoundary>
                <Suspense
                  fallback={
                    <p className="scene-loading mono" role="status">
                      The stars are gathering…
                    </p>
                  }
                >
                  <Constellation onRelive={relive} />
                </Suspense>
              </ChunkBoundary>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Owner key: in normal flow at the very bottom of the page, never over content. */}
        {owner && (
          <p className="owner-lock-row">
            {stage === 'constellation' && (
              <button
                type="button"
                className="owner-lock mono"
                aria-pressed={unlockAll}
                onClick={() => {
                  setOwnerUnlockAll(!unlockAll);
                  setUnlockAll(!unlockAll);
                }}
              >
                Owner: unlock all{unlockAll ? ' ✓' : ''}
              </button>
            )}
            <button type="button" className="owner-lock mono" onClick={lockAgain}>
              Lock again
            </button>
          </p>
        )}
      </div>

      {resetOpen && <ResetExperience onClose={closeReset} />}

      {TEST_CLOCK_ENABLED && <DevPanel />}
    </>
  );
}
