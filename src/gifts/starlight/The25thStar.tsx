import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { loadAvatar } from '../../avatar/config';
import { sparklePath } from '../../avatar/parts';
import { PrincessAvatar } from '../../components/Avatar/PrincessAvatar';
import { REALMS, giftsInRealm, GIFTS } from '../../content/gifts';
import { personal } from '../../content/personal';
import { finaleCopy as T } from '../../content/starlight';
import { starPosition } from '../../constellation/layout';
import { loadVisited } from '../../constellation/visited';
import type { GiftBodyProps } from '../registry';
import { PaperCard } from '../shared/PaperCard';
import { dragonStore, shownLook } from '../dragons/dragon';
import { Dragon } from '../dragons/DragonArt';
import '../shared/shared.css';
import './starlight.css';

/** The constellation (100 × 156 sky) drawn small at the top of a 100 × 150 scene. */
const SKY = 'translate(22 1) scale(0.56)';
const FINAL = { x: 50, y: 78 };

/** #25 THE 25th STAR – the lines join, the brightest star shines over her princess (and her dragon), and the last words. */
export default function The25thStar({ reduced, onClose }: GiftBodyProps) {
  const [run, setRun] = useState(0);
  const [look] = useState(loadAvatar);
  const [dragon] = useState(() => dragonStore.load());
  const visited = useMemo(() => new Set(loadVisited(undefined, GIFTS.map((g) => g.id))), []);
  const card = useRef<HTMLDivElement>(null);

  const segs = useMemo(() => {
    const out: { a: { x: number; y: number }; b: { x: number; y: number }; colour: string; key: string; lit: boolean }[] = [];
    for (const r of REALMS) {
      const gifts = giftsInRealm(r.id);
      const pts = gifts.map((_, i) => starPosition(r.id, i));
      const pairs: [number, number][] = r.id === 'starlight' ? [0, 1, 2, 3].map((i) => [i, 4]) : pts.slice(1).map((_, i) => [i, i + 1]);
      for (const [i, j] of pairs) out.push({ a: pts[i], b: pts[j], colour: r.colour, key: `${r.id}-${i}-${j}`, lit: visited.has(gifts[i].id) || visited.has(gifts[j].id) });
    }
    return out;
  }, [visited]);

  const stars = useMemo(
    () =>
      REALMS.flatMap((r) =>
        giftsInRealm(r.id).map((g, i) => ({ id: g.id, p: starPosition(r.id, i), colour: r.colour, final: g.kind === 'finale', seen: visited.has(g.id) })),
      ),
    [visited],
  );
  const seen = stars.filter((s) => s.seen && !s.final).length;

  useEffect(() => {
    audio.init();
    const ids = [0, 2, 4, 7].map((n, i) => window.setTimeout(() => audio.chime(n), (reduced ? 200 : 2200) + i * 220));
    return () => ids.forEach(clearTimeout);
  }, [run, reduced]);

  const label = T.skyLabel(seen) + (dragon.hatched ? T.withDragon(dragon.name) : T.alone);
  return (
    <div className={`gx fs ${reduced ? 'is-still' : ''}`}>
      <p className="gx__lead serif">{T.lead}</p>
      <div className="gx__stage fs-stage" key={run}>
        <svg viewBox="0 0 100 150" role="img" aria-label={label}>
          <defs>
            <radialGradient id="fs-sky" cx="0.5" cy="0.33" r="0.8">
              <stop offset="0" stopColor="#2a2f6a" />
              <stop offset="1" stopColor="#060c22" />
            </radialGradient>
            <radialGradient id="fs-halo" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
              <stop offset="0.25" stopColor="#ffe9a8" stopOpacity="0.6" />
              <stop offset="1" stopColor="#a8dfff" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="fs-prism" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffd6f0" />
              <stop offset="0.5" stopColor="#fff3c4" />
              <stop offset="1" stopColor="#bfe3ff" />
            </linearGradient>
          </defs>
          <rect width="100" height="150" fill="url(#fs-sky)" />
          {Array.from({ length: 40 }, (_, i) => (
            <circle key={i} cx={(i * 37.3) % 100} cy={(i * 23.7) % 120} r={i % 4 === 0 ? 0.35 : 0.22} fill="#fff" opacity={0.25 + (i % 5) * 0.1} />
          ))}
          <g transform={SKY}>
            {segs.map((s, i) => (
              <line
                key={s.key}
                className={`fs-line ${s.lit ? 'is-lit' : ''}`}
                style={{ ['--i' as string]: i }}
                x1={s.a.x}
                y1={s.a.y}
                x2={s.b.x}
                y2={s.b.y}
                stroke={s.colour}
                strokeWidth={s.lit ? 0.9 : 0.6}
                strokeLinecap="round"
                pathLength={1}
              />
            ))}
            {stars
              .filter((s) => !s.final)
              .map((s, i) => (
                <g key={s.id} className={`fs-star ${s.seen ? 'is-seen' : ''}`} style={{ ['--i' as string]: i % 7 }}>
                  {s.seen && <circle cx={s.p.x} cy={s.p.y} r="4.2" fill={s.colour} opacity="0.25" />}
                  <path d={sparklePath(s.p.x, s.p.y, s.seen ? 2.8 : 1.8)} fill={s.seen ? '#fff8e0' : s.colour} opacity={s.seen ? 1 : 0.6} />
                </g>
              ))}
            {/* the brightest star */}
            <g className="fs-final">
              <circle cx={FINAL.x} cy={FINAL.y} r="20" fill="url(#fs-halo)" />
              <g className="fs-rays" stroke="#fff3c4" strokeWidth="0.5" strokeLinecap="round" opacity="0.8">
                {Array.from({ length: 12 }, (_, i) => {
                  const a = (i * Math.PI) / 6;
                  return <path key={i} d={`M${FINAL.x + Math.cos(a) * 6} ${FINAL.y + Math.sin(a) * 6} L${FINAL.x + Math.cos(a) * (i % 2 ? 11 : 15)} ${FINAL.y + Math.sin(a) * (i % 2 ? 11 : 15)}`} />;
                })}
              </g>
              <path d={sparklePath(FINAL.x, FINAL.y, 7)} fill="url(#fs-prism)" />
            </g>
          </g>
          {/* a soft beam from the star to her */}
          <path className="fs-beam" d="M50 46 L36 132 H66 Z" fill="#fff3c4" opacity="0.08" />
          {/* the hill */}
          <path d="M0 150 V128 Q50 112 100 128 V150 Z" fill="#141a3a" />
          <path d="M0 150 V136 Q50 124 100 136 V150 Z" fill="#0c1230" />
          <g className="fs-her">
            <g transform={dragon.hatched ? 'translate(25 86)' : 'translate(32 86)'}>
              <PrincessAvatar config={look} size={36} />
            </g>
            {dragon.hatched && <Dragon look={shownLook(dragon)} live={!reduced} x={55} y={105} size={24} />}
          </g>
          {[[12, 30], [88, 26], [8, 92], [93, 100], [50, 6]].map(([x, y], i) => (
            <path key={i} className="fs-twinkle" style={{ ['--i' as string]: i }} d={sparklePath(x, y, 1.6)} fill="#fff3c4" />
          ))}
        </svg>
      </div>

      <h3 className="fs-happy serif">{T.happy}</h3>
      <div ref={card} className="fs-card">
        <PaperCard signature={personal.finale.signature || undefined}>
          {personal.finale.message.split(/\n{2,}/).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </PaperCard>
      </div>

      <div className="gx__actions">
        <button type="button" className="btn btn--ghost btn--small" onClick={() => setRun((n) => n + 1)}>
          <RotateCcw size={16} aria-hidden="true" /> {T.again}
        </button>
      </div>
      {onClose && (
        <button type="button" className="gx__link" onClick={onClose}>
          <Sparkles size={16} aria-hidden="true" /> {T.back}
        </button>
      )}
    </div>
  );
}
