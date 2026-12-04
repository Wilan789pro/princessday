import { useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { loadAvatar } from '../../avatar/config';
import { sparklePath } from '../../avatar/parts';
import { PrincessAvatar } from '../../components/Avatar/PrincessAvatar';
import { GIFTS, OUTER_REALMS, giftsInRealm } from '../../content/gifts';
import { personal } from '../../content/personal';
import { finaleCopy as T } from '../../content/finale';
import { starPosition } from '../../constellation/layout';
import { loadVisited } from '../../constellation/visited';
import type { GiftBodyProps } from '../registry';
import { PaperCard } from '../shared/PaperCard';
import { usePoster } from '../shared/poster';
import { dragonName, dragonStore, shownLook } from '../dragons/dragon';
import { Dragon } from '../dragons/DragonArt';
import '../shared/shared.css';
import './finale.css';

/** The five-star sky (100 × 120, constellation/layout) drawn small at the top of the 100 × 150 scene. */
const SKY = { dx: 20, dy: 3, k: 0.6 };
const toScene = (p: { x: number; y: number }) => ({ x: SKY.dx + p.x * SKY.k, y: SKY.dy + p.y * SKY.k });

/** Lanterns rising from the hill: x, size, delay (s), drift. Fixed, so the scene is the same every time. */
export const FINALE_LANTERNS = Array.from({ length: 16 }, (_, i) => ({
  x: 6 + ((i * 41) % 88),
  s: 0.8 + ((i * 7) % 5) * 0.12,
  d: (i * 0.85) % 9,
  drift: ((i % 5) - 2) * 1.6,
  y: 20 + ((i * 29) % 90),
}));

/** #11 THE 25th STAR – the four realm stars join the brightest; her princess and her named dragon beneath it; lanterns rise; the last words. */
export default function The25thStar({ reduced }: GiftBodyProps) {
  const [run, setRun] = useState(0);
  const [look] = useState(loadAvatar);
  const [dragon] = useState(() => dragonStore.load());
  const poster = usePoster();
  const visited = useMemo(() => new Set(loadVisited(undefined, GIFTS.map((g) => g.id))), []);
  const centre = toScene(starPosition('finale'));
  const outer = useMemo(
    () => OUTER_REALMS.map((r) => ({ r, p: toScene(starPosition(r.id)), warm: giftsInRealm(r.id).some((g) => visited.has(g.id)) })),
    [visited],
  );
  const warm = outer.filter((o) => o.warm).length;

  useEffect(() => {
    audio.init();
    const ids = [0, 2, 4, 7].map((n, i) => window.setTimeout(() => audio.chime(n), (reduced ? 200 : 2200) + i * 220));
    return () => ids.forEach(clearTimeout);
  }, [run, reduced]);

  const label = T.skyLabel(warm) + (dragon.hatched ? T.withDragon(dragonName(dragon)) : '') + T.lanterns + (poster ? T.poster : '');
  return (
    <div className={`gx fs ${reduced ? 'is-still' : ''}`}>
      <p className="gx__lead serif">{T.lead}</p>
      <div className="gx__stage fs-stage" key={run}>
        <svg viewBox="0 0 100 150" role="img" aria-label={label}>
          <defs>
            <radialGradient id="fs-sky" cx="0.5" cy="0.3" r="0.85">
              <stop offset="0" stopColor="#2a2f6a" />
              <stop offset="1" stopColor="#060c22" />
            </radialGradient>
            <radialGradient id="fs-halo" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
              <stop offset="0.25" stopColor="#ffe9a8" stopOpacity="0.6" />
              <stop offset="1" stopColor="#a8dfff" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="fs-lantern" cx="0.5" cy="0.6" r="0.6">
              <stop offset="0" stopColor="#fff3c4" />
              <stop offset="0.55" stopColor="#ffb85a" />
              <stop offset="1" stopColor="#e0703a" />
            </radialGradient>
            <linearGradient id="fs-prism" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffd6f0" />
              <stop offset="0.5" stopColor="#fff3c4" />
              <stop offset="1" stopColor="#bfe3ff" />
            </linearGradient>
            {poster && (
              <clipPath id="fs-poster-clip">
                <rect x="81" y="113" width="10" height="13" />
              </clipPath>
            )}
          </defs>
          <rect width="100" height="150" fill="url(#fs-sky)" />
          {Array.from({ length: 40 }, (_, i) => (
            <circle key={i} cx={(i * 37.3) % 100} cy={(i * 23.7) % 120} r={i % 4 === 0 ? 0.35 : 0.22} fill="#fff" opacity={0.25 + (i % 5) * 0.1} />
          ))}

          {/* the four realm stars join the centre */}
          {outer.map(({ r, p, warm: w }, i) => (
            <line
              key={r.id}
              className={`fs-line ${w ? 'is-lit' : ''}`}
              style={{ ['--i' as string]: i }}
              x1={p.x}
              y1={p.y}
              x2={centre.x}
              y2={centre.y}
              stroke={r.colour}
              strokeWidth={w ? 0.8 : 0.5}
              strokeLinecap="round"
              pathLength={1}
            />
          ))}
          {outer.map(({ r, p, warm: w }, i) => (
            <g key={r.id} className={`fs-star ${w ? 'is-seen' : ''}`} style={{ ['--i' as string]: i }}>
              <circle cx={p.x} cy={p.y} r="4.6" fill={r.colour} opacity={w ? 0.3 : 0.14} />
              <path d={sparklePath(p.x, p.y, w ? 3 : 2.3)} fill={w ? '#fff8e0' : r.colour} />
            </g>
          ))}
          {/* the brightest star */}
          <g className="fs-final">
            <circle cx={centre.x} cy={centre.y} r="17" fill="url(#fs-halo)" />
            <g className="fs-rays" stroke="#fff3c4" strokeWidth="0.5" strokeLinecap="round" opacity="0.8">
              {Array.from({ length: 12 }, (_, i) => {
                const a = (i * Math.PI) / 6;
                const r = i % 2 ? 10 : 13;
                return <path key={i} d={`M${centre.x + Math.cos(a) * 5.5} ${centre.y + Math.sin(a) * 5.5} L${centre.x + Math.cos(a) * r} ${centre.y + Math.sin(a) * r}`} />;
              })}
            </g>
            <path d={sparklePath(centre.x, centre.y, 6.5)} fill="url(#fs-prism)" />
          </g>

          {/* lanterns rising softly (scattered and still under reduced motion) */}
          <g className="fs-lanterns">
            {FINALE_LANTERNS.map((l, i) => (
              <g
                key={i}
                className="fs-lantern"
                style={{ ['--d' as string]: `${l.d}s`, ['--drift' as string]: `${l.drift}px` }}
                transform={reduced ? `translate(${l.x} ${l.y})` : `translate(${l.x} 128)`}
              >
                <g>
                  <g transform={`scale(${l.s})`}>
                    <circle r="3" fill="#ffb85a" opacity="0.18" />
                    <path d="M-1.3 -1.6 H1.3 L1.6 1.4 H-1.6 Z" fill="url(#fs-lantern)" />
                  </g>
                </g>
              </g>
            ))}
          </g>

          {/* a soft beam from the star to her */}
          <path className="fs-beam" d={`M${centre.x} ${centre.y + 6} L36 132 H66 Z`} fill="#fff3c4" opacity="0.07" />
          {/* the hill */}
          <path d="M0 150 V128 Q50 112 100 128 V150 Z" fill="#141a3a" />
          <path d="M0 150 V136 Q50 124 100 136 V150 Z" fill="#0c1230" />

          {poster && (
            <g className="fs-poster">
              <path d="M83 128 L86 112 L89 128 M86 112 V129" stroke="#8a6a2a" strokeWidth="0.7" fill="none" />
              <rect x="79.8" y="111.8" width="12.4" height="15.4" rx="0.4" fill="#c99556" />
              <image href={poster} x="81" y="113" width="10" height="13" preserveAspectRatio="xMidYMid slice" clipPath="url(#fs-poster-clip)" />
            </g>
          )}

          <g className="fs-her">
            <g transform={dragon.hatched ? 'translate(27 88)' : 'translate(37 88)'}>
              <PrincessAvatar config={look} size={40} />
            </g>
            {dragon.hatched && (
              <>
                <Dragon look={shownLook(dragon)} live={!reduced} x={54} y={104} size={24} />
                <text className="fs-name" x="66" y="133" textAnchor="middle">
                  {dragonName(dragon)}
                </text>
              </>
            )}
          </g>
          {[[8, 30], [92, 26], [6, 92], [95, 100], [50, 4]].map(([x, y], i) => (
            <path key={i} className="fs-twinkle" style={{ ['--i' as string]: i }} d={sparklePath(x, y, 1.4)} fill="#fff3c4" />
          ))}
        </svg>
      </div>

      <div className="fs-card">
        <PaperCard signature={personal.finale.signature || undefined}>
          {personal.finale.message.split(/\n{2,}/).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </PaperCard>
      </div>
      <h3 className="fs-happy serif">{T.happy}</h3>

      <div className="gx__actions">
        <button type="button" className="btn btn--ghost btn--small" onClick={() => setRun((n) => n + 1)}>
          <RotateCcw size={16} aria-hidden="true" /> {T.again}
        </button>
      </div>
    </div>
  );
}
