import { useReducedMotion } from 'framer-motion';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { EARRINGS, LOBES } from '../../avatar/accessories/earrings';
import { NECKLACES } from '../../avatar/accessories/necklaces';
import { CROWNS } from '../../avatar/crowns';
import { DEFAULT_AVATAR, type AvatarAnimation, type AvatarConfig } from '../../avatar/config';
import { LIKENESS, RIM_LIGHT, type Likeness } from '../../avatar/likeness';
import { LINER, mirrorPoint } from '../../avatar/liner';
import { OUTFITS } from '../../avatar/outfits';
import { BLUSHES, GEMS, GOWN_COLOURS, LIPS, SHADOWS } from '../../avatar/palette';
import { Brilliant, heartPath } from '../../avatar/gems';
import { GOLD, sparklePath } from '../../avatar/parts';
import { SEATED_WAIST, SeatedLower } from '../../avatar/seated';
import { TEST_CLOCK_ENABLED } from '../../utils/clock';
import './PrincessAvatar.css';

export interface PrincessAvatarProps {
  config?: AvatarConfig;
  animation?: AvatarAnimation;
  /** Change this number to play a wave/celebrate again. */
  replay?: number;
  /** Called when a wave or celebrate has finished (she returns to idle). */
  onAnimationEnd?: () => void;
  /** Height in px (width is 2/3 of it). */
  size?: number;
  /** A soft warm spotlight behind her, so she reads on any dark background. */
  glow?: boolean;
  /** "happy" (soft open smile, curved eyes); Celebrate always uses it. */
  expression?: 'default' | 'happy';
  /** "seated": on a sofa – knees forward, shins hanging (the Lounge). */
  pose?: 'standing' | 'seated';
  /** Seated only: feet swing and she sways a little (music playing). Off under reduced motion. */
  swaying?: boolean;
  /** Something she wears on her front wrist (drawn in the arm's own frame, so it moves with it) – e.g. her bracelet in the finale. */
  wrist?: ReactNode;
  /** DEVELOPMENT ONLY: live likeness tuning from the preview page. Ignored in production. */
  tuning?: Partial<Likeness>;
  className?: string;
}

const SPARKS = Array.from({ length: 9 }, (_, i) => {
  const a = (i / 9) * Math.PI * 2 - Math.PI / 2;
  return { x: 100 + Math.cos(a) * 82, y: 112 + Math.sin(a) * 78, d: (i % 3) * 0.08 };
});

/**
 * PRINCESS PRISM – her illustrated chibi avatar.
 * Layers (back → front): back hair, back arm + sleeve, outfit, neck, face,
 * front hair/fringe, sunglasses, crown, front arm + sleeve.
 * Her likeness comes only from LIKENESS (avatar/likeness.ts); the config
 * changes clothes, crown, gem colour and sunglasses – never her face or hair.
 *
 * Motion is CSS keyframes on SVG groups (PrincessAvatar.css), not Framer
 * transforms: Framer 11 drops transforms on SVG elements it hasn't measured.
 */
export function PrincessAvatar({
  config = DEFAULT_AVATAR,
  animation = 'idle',
  replay = 0,
  onAnimationEnd,
  size = 240,
  glow = false,
  expression = 'default',
  tuning,
  className,
  pose = 'standing',
  swaying = false,
  wrist,
}: PrincessAvatarProps) {
  const L: Likeness = TEST_CLOCK_ENABLED && tuning ? { ...LIKENESS, ...tuning } : LIKENESS;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const reduced = !!useReducedMotion();
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  const [play, setPlay] = useState<AvatarAnimation>(animation);
  const [blink, setBlink] = useState(false);
  const endRef = useRef(onAnimationEnd);
  endRef.current = onAnimationEnd;

  const live = !reduced && !hidden;
  const mode: AvatarAnimation = live ? play : 'none';

  useEffect(() => setPlay(animation), [animation, replay]);

  const finish = () => {
    setPlay('idle');
    endRef.current?.();
  };

  // Pause everything while the page is hidden.
  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Reduced motion / hidden: a one-off animation counts as finished at once.
  useEffect(() => {
    if (!live && (play === 'wave' || play === 'celebrate')) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, play]);

  // Celebrate: one happy bounce + sparkle burst, then back to idle.
  useEffect(() => {
    if (mode !== 'celebrate') return;
    const id = setTimeout(finish, 1300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, replay]);

  // Blink every 3–6 s (≈120 ms), sometimes twice.
  useEffect(() => {
    if (mode === 'none') {
      setBlink(false);
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
    const schedule = () => {
      at(3000 + Math.random() * 3000, () => {
        setBlink(true);
        at(120, () => setBlink(false));
        if (Math.random() < 0.25) {
          at(260, () => setBlink(true));
          at(380, () => setBlink(false));
        }
        schedule();
      });
    };
    schedule();
    return () => timers.forEach(clearTimeout);
  }, [mode]);

  const outfit = OUTFITS[config.outfit] ?? OUTFITS.casual;
  const gown = GOWN_COLOURS[config.colour] ?? GOWN_COLOURS[DEFAULT_AVATAR.colour];
  const crown = config.crown === 'none' ? null : CROWNS[config.crown] ?? null;
  const gem = (GEMS[config.gem] ?? GEMS[DEFAULT_AVATAR.gem]).colour;
  const breathe = mode !== 'none';
  const waving = mode === 'wave';
  const celebrating = mode === 'celebrate';
  const happy = expression === 'happy' || celebrating;
  const Sleeve = outfit.Sleeve;
  const Body = outfit.Body;
  const seated = pose === 'seated';
  const swing = seated && swaying && live;
  const waist = SEATED_WAIST[config.outfit] ?? SEATED_WAIST.casual;

  // Glam: a layer on top of her face. 'natural' lips are her own (LIKENESS).
  const lipShade = LIPS[config.lips] ?? LIPS.natural;
  const lip = lipShade.colour ?? L.lip;
  const blushTint = BLUSHES[config.blush]?.colour ?? null;
  const shadowTint = SHADOWS[config.shadow]?.colour ?? null;
  const liner = LINER[config.liner] ?? LINER.flick;
  const earring = config.earrings === 'none' ? null : EARRINGS[config.earrings] ?? null;
  const necklace = config.necklace === 'none' ? null : NECKLACES[config.necklace] ?? null;

  const arm = (
    <>
      <path d="M-7 0 Q-9 28 -3 54 L11 54 Q12 26 7 0 Z" fill={L.skin} />
      <circle cx="4" cy="59" r="6.6" fill={L.skin} />
      <path d="M-1 61 Q4 65 9 61" stroke={L.skinShade} strokeOpacity="0.6" strokeWidth="1" fill="none" />
      <Sleeve gown={gown} rim={RIM_LIGHT} />
    </>
  );

  return (
    <svg
      className={className}
      viewBox="0 0 200 300"
      width={(size * 2) / 3}
      height={size}
      role="img"
      aria-label="Princess Prism"
      data-animation={mode}
      style={{ overflow: 'visible' }}
    >
      <defs>
        <radialGradient id={`${uid}glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFD89A" stopOpacity="0.42" />
          <stop offset="0.55" stopColor="#F2C66D" stopOpacity="0.12" />
          <stop offset="1" stopColor="#F2C66D" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}lens`} x1="0" y1="0" x2="1" y2="1">
          {/* lighter, glossy, reflective lenses – a soft sky-and-plum mirror, never dark blobs */}
          <stop offset="0" stopColor="#C9D6F2" />
          <stop offset="0.38" stopColor="#6F6A96" />
          <stop offset="0.62" stopColor="#3E3A5A" />
          <stop offset="1" stopColor="#B59FCF" />
        </linearGradient>
        {shadowTint && (
          <linearGradient id={`${uid}shadow`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.1" stopColor={shadowTint} stopOpacity="0.85" />
            <stop offset="0.55" stopColor={shadowTint} stopOpacity="0.5" />
            <stop offset="0.9" stopColor={shadowTint} stopOpacity="0" />
          </linearGradient>
        )}
      </defs>

      {glow && <circle cx="100" cy="150" r="100" fill={`url(#${uid}glow)`} />}

      {seated && (
        <defs>
          <clipPath id={`${uid}waist`}>
            <rect x="-20" y="-40" width="240" height={waist + 40} />
          </clipPath>
        </defs>
      )}
      <g className={swing ? 'pa-sway' : undefined} data-pose={pose}>
      <g key={celebrating ? `bounce-${replay}` : 'still'} className={celebrating ? 'pa-bounce' : undefined}>
        <g className={breathe ? 'pa-breathe' : undefined}>
          {/* 1. back hair – shoulder length, softly layered, with a warm rim */}
          <path
            d="M100 32 C58 32 42 62 44 102 C45 130 42 156 47 176 Q52 186 60 178 Q66 186 72 176 L78 170 L122 170 L128 176 Q134 186 140 178 Q148 186 153 176 C158 156 155 130 156 102 C158 62 142 32 100 32 Z"
            fill={L.hair}
            stroke={RIM_LIGHT}
            strokeOpacity="0.32"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M50 110 Q48 140 52 168 M150 110 Q152 140 148 168" stroke={L.hairSheen} strokeOpacity="0.4" strokeWidth="2" fill="none" strokeLinecap="round" />

          {/* 2. back arm + sleeve (her right arm, mirrored) */}
          <g transform="translate(69 168) scale(-1 1)">{arm}</g>

          {/* 3–4. body + outfit */}
          {seated ? (
            <>
              <g clipPath={`url(#${uid}waist)`}>
                <Body gown={gown} skin={L.skin} rim={RIM_LIGHT} sparkleHem={false} print={config.print === 'hearts-diamonds'} moving={false} />
              </g>
              <SeatedLower outfit={config.outfit} gown={gown} skin={L.skin} rim={RIM_LIGHT} sparkleHem={config.sparkleHem} swinging={swing} />
            </>
          ) : (
            <Body gown={gown} skin={L.skin} rim={RIM_LIGHT} sparkleHem={config.sparkleHem} diamondHem={config.diamondHem} print={config.print === 'hearts-diamonds'} moving={breathe} />
          )}

          {/* 5. neck + ears + head */}
          <path d="M91 134 L91 162 Q100 167 109 162 L109 134 Z" fill={L.skin} />
          <path d="M91 141 Q100 150 109 141 L109 149 Q100 156 91 149 Z" fill={L.skinShade} fillOpacity="0.55" />
          <ellipse cx="58" cy="107" rx="5" ry="8" fill={L.skin} />
          <path d="M57 103 Q55 107 57.5 111" stroke={L.skinShade} strokeWidth="1.1" fill="none" />
          <ellipse cx="142" cy="107" rx="5" ry="8" fill={L.skin} />
          <path d="M143 103 Q145 107 142.5 111" stroke={L.skinShade} strokeWidth="1.1" fill="none" />
          <path d="M58 98 C58 66 78 50 100 50 C122 50 142 66 142 98 C142 124 124 144 100 146 C76 144 58 124 58 98 Z" fill={L.skin} />
          {necklace && <necklace.Art gem={gem} />}

          {/* 6. face – her features first, then glam on top in this order:
                 eyeshadow → eyes → eyeliner → brows → blush → lips → sparkle */}
          {shadowTint && (
            <g data-glam="eyeshadow">
              <ellipse cx="82" cy="100" rx="11.5" ry="8.5" fill={`url(#${uid}shadow)`} />
              <ellipse cx="118" cy="100" rx="11.5" ry="8.5" fill={`url(#${uid}shadow)`} />
            </g>
          )}
          {blink ? (
            <g stroke={L.liner} strokeWidth="2.2" strokeLinecap="round" fill="none">
              <path d={`M73 105 Q82 109.5 91 105${liner.blinkTail ? ` M73 105 L${liner.blinkTail}` : ''}`} />
              <path d={`M109 105 Q118 109.5 127 105${liner.blinkTail ? ` M127 105 L${mirrorPoint(liner.blinkTail)}` : ''}`} />
            </g>
          ) : (
            <g>
              {[82, 118].map((x) => (
                <g key={x}>
                  <ellipse cx={x} cy="106" rx="6.2" ry="7.2" fill={L.eyes} />
                  <ellipse cx={x + 0.4} cy="107" rx="3" ry="3.6" fill="#120A07" />
                  <circle cx={x + 2.6} cy="103" r="1.8" fill="#fff" />
                  <circle cx={x - 2} cy="109.4" r="0.9" fill="#fff" fillOpacity="0.7" />
                  <path d={`M${x - 7} 111 Q${x} 114 ${x + 7} 111`} stroke={L.liner} strokeOpacity="0.35" strokeWidth="0.8" fill="none" />
                  {happy && (
                    // happy: her cheeks lift and the lower eye curves upwards
                    <g data-expression="happy-eyes">
                      <path d={`M${x - 8} 113.5 Q${x} 103 ${x + 8} 113.5 L${x + 8} 116 L${x - 8} 116 Z`} fill={L.skin} />
                      <path d={`M${x - 6.5} 111.3 Q${x} 105.5 ${x + 6.5} 111.3`} stroke={L.liner} strokeOpacity="0.5" strokeWidth="0.9" fill="none" />
                    </g>
                  )}
                </g>
              ))}
              {/* eyeliner – her signature is the flick */}
              <g stroke={L.liner} strokeLinecap="round" fill="none" data-liner={config.liner} opacity={liner.opacity}>
                <path d="M72.5 103.5 Q82 96 91.5 101.5" strokeWidth={liner.width} />
                <path d="M108.5 101.5 Q118 96 127.5 103.5" strokeWidth={liner.width} />
                {liner.tail && (
                  <>
                    <path d={`M72.5 103.5 L${liner.tail}`} strokeWidth={liner.tailWidth} />
                    <path d={`M127.5 103.5 L${mirrorPoint(liner.tail)}`} strokeWidth={liner.tailWidth} />
                  </>
                )}
              </g>
              {liner.wing && (
                <g fill={L.liner}>
                  <path d={liner.wing} />
                  <path d={liner.wing} transform="matrix(-1 0 0 1 200 0)" />
                </g>
              )}
            </g>
          )}
          {/* brows */}
          <path d="M71 91 Q80 84 92 88 Q81 87.5 72 93.2 Z" fill={L.liner} />
          <path d="M129 91 Q120 84 108 88 Q119 87.5 128 93.2 Z" fill={L.liner} />
          {/* her natural cheek blush, then the blush she adds */}
          <ellipse cx="75" cy="120" rx="8" ry="4.5" fill={L.blush} fillOpacity={happy ? 0.65 : 0.5} />
          <ellipse cx="125" cy="120" rx="8" ry="4.5" fill={L.blush} fillOpacity={happy ? 0.65 : 0.5} />
          {blushTint && (
            <g fill={blushTint} fillOpacity="0.42" data-glam="blush">
              <ellipse cx="74" cy="119" rx="9.5" ry="5.4" />
              <ellipse cx="126" cy="119" rx="9.5" ry="5.4" />
            </g>
          )}
          <path d="M98.5 117 Q100.5 120.5 103 118.5" stroke={L.skinShade} strokeWidth="1.4" strokeLinecap="round" fill="none" />
          {happy ? (
            // happy: a soft open smile
            <g data-expression="happy-mouth">
              <path d="M89.5 126 Q100 140 110.5 126 Q100 129.5 89.5 126 Z" fill="#5A2420" stroke={lip} strokeWidth={lipShade.colour ? 1.9 : 1.3} strokeLinejoin="round" />
              <path d="M92.5 127.2 Q100 130 107.5 127.2 L106.6 129 Q100 131.4 93.4 129 Z" fill="#FFF4EE" fillOpacity="0.92" />
              <path d="M94.5 133.5 Q100 138 105.5 133.5 Q100 135.2 94.5 133.5 Z" fill="#C9666A" />
            </g>
          ) : (
            <>
              <path d="M91 128 Q100 132.5 109.5 127 Q100 137 91 128 Z" fill={lip} data-glam={lipShade.colour ? 'lips' : undefined} />
              <path d="M91 128 Q100 132 109.5 127" stroke={L.liner} strokeOpacity="0.45" strokeWidth="1" fill="none" strokeLinecap="round" />
            </>
          )}
          {lipShade.gloss && <path d={happy ? 'M95 136 Q100 138.4 105 136' : 'M96 131.6 Q100 133.2 104 131.4'} stroke="#fff" strokeOpacity="0.7" strokeWidth="1.1" strokeLinecap="round" fill="none" />}
          {config.sparkle && (
            <g fill="#FFFDF4" data-glam="sparkle">
              <ellipse cx="70" cy="114" rx="4.5" ry="2.2" fillOpacity="0.22" transform="rotate(-18 70 114)" />
              <ellipse cx="130" cy="114" rx="4.5" ry="2.2" fillOpacity="0.22" transform="rotate(18 130 114)" />
              <path d={sparklePath(68.5, 113, 2.6)} />
              <path d={sparklePath(131.5, 113, 2.6)} />
            </g>
          )}
          {/* a tiny diamond cheek gem, or a heart beauty mark, high on her right cheek */}
          {config.cheek === 'diamond-gem' && (
            <g data-glam="cheek-gem">
              <Brilliant x={128.5} y={111.5} r={1.9} />
            </g>
          )}
          {config.cheek === 'heart-mark' && <path data-glam="heart-mark" d={heartPath(127.5, 112.5, 1.5)} fill="#7A2238" />}

          {/* 7. front hair: wispy curtain fringe, slightly parted, and face-framing strands */}
          {/* sunglasses pushed further back when a crown is worn: they sit behind the fringe, peeking over the top of her head */}
          {config.sunglasses && crown && <Sunglasses lens={`url(#${uid}lens)`} back />}
          <path
            d="M54 100 C52 60 74 38 100 38 C126 38 148 60 146 100 C144 96 142 93 140 92 Q138 82 134 90 Q132 78 127 86 Q124 76 120 85 Q117 74 113 81 Q110 72 106 80 Q104 70 101 68 Q99 72 96 79 Q93 71 89 83 Q86 74 82 80 Q79 75 75 87 Q71 78 68 85 Q65 82 62 92 C59 95 56 98 54 100 Z"
            fill={L.hair}
            stroke={RIM_LIGHT}
            strokeOpacity="0.3"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* wisps falling across the forehead */}
          <path d="M101 69 Q99 78 97 86 M106 79 Q108 85 111 89 M89 82 Q87 87 85 90 M120 84 Q122 88 125 91" stroke={L.hair} strokeWidth="1.1" strokeLinecap="round" fill="none" />
          <path d="M141 84 C148 108 148 136 139 158 C137 140 137 116 134 92 Z" fill={L.hair} stroke={RIM_LIGHT} strokeOpacity="0.35" strokeWidth="1" />
          <path d="M62 84 C57 100 58 114 61 124 C62 112 62 100 65 90 Z" fill={L.hair} />
          <path d="M92 79 Q90 86 88 92 M108 79 Q110 86 113 91" stroke={L.hair} strokeWidth="1.3" strokeLinecap="round" fill="none" />
          <path d="M70 56 Q100 40 130 56" stroke={L.hairSheen} strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" fill="none" />

          {/* earring at her visible (left) lobe, over the strand */}
          {/* her right ear is always behind the face-framing strand, so only the left earring shows */}
          {earring && <earring.Art x={LOBES[0][0]} y={LOBES[0][1]} gem={gem} />}

          {/* 8. sunglasses pushed up – a little further back when a crown is worn */}
          {config.sunglasses && !crown && <Sunglasses lens={`url(#${uid}lens)`} />}

          {/* 9. crown */}
          {crown && <crown.Art gem={gem} />}

          {/* 10. front arm + sleeve – waves from the shoulder */}
          <g transform="translate(131 168)">
            <g
              key={waving ? `wave-${replay}` : 'rest'}
              className={`pa-arm${waving ? ' pa-wave' : ''}`}
              onAnimationEnd={(e) => {
                if (e.animationName === 'pa-wave') finish();
              }}
            >
              {/* invisible box centred on the shoulder, so the arm rotates around it */}
              <rect x="-80" y="-80" width="160" height="160" fill="none" />
              {arm}
              {wrist && <g transform="translate(2.5 50)">{wrist}</g>}
            </g>
          </g>
        </g>
      </g>
      </g>

      {celebrating &&
        SPARKS.map((s, i) => (
          <path
            key={`${replay}-${i}`}
            className="pa-spark"
            d={`M${s.x} ${s.y - 6} L${s.x + 1.6} ${s.y - 1.6} L${s.x + 6} ${s.y} L${s.x + 1.6} ${s.y + 1.6} L${s.x} ${s.y + 6} L${s.x - 1.6} ${s.y + 1.6} L${s.x - 6} ${s.y} L${s.x - 1.6} ${s.y - 1.6} Z`}
            fill={GOLD}
            style={{ animationDelay: `${s.d}s` }}
          />
        ))}
    </svg>
  );
}

export default PrincessAvatar;

/**
 * Her signature sunglasses, pushed up on her head. `back`: pushed further
 * back (higher, a touch smaller) so a crown can sit in front of them.
 */
function Sunglasses({ lens, back = false }: { lens: string; back?: boolean }) {
  if (back) {
    // Pushed further back: higher on her head and wider apart, tilted with the curve of her head,
    // so the crown sits in front of the bridge and the lenses show on either side of it.
    return (
      <g>
        <path d="M61 37 L53 54 M139 37 L147 54" stroke="#26252E" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M86 32 Q100 28 114 32" stroke="#2E2D38" strokeWidth="2" fill="none" strokeLinecap="round" />
        <ellipse cx="73" cy="36" rx="13.5" ry="7" fill={lens} stroke="#4A4660" strokeWidth="1.6" transform="rotate(-16 73 36)" />
        <ellipse cx="127" cy="36" rx="13.5" ry="7" fill={lens} stroke="#4A4660" strokeWidth="1.6" transform="rotate(16 127 36)" />
        <path d="M64 35 Q69 30 76 30 M124 30 Q131 30 136 35" stroke="#fff" strokeOpacity="0.85" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        <circle cx="80" cy="38" r="1.3" fill="#fff" fillOpacity="0.85" />
        <circle cx="134" cy="38" r="1.3" fill="#fff" fillOpacity="0.85" />
      </g>
    );
  }
  return (
    <g>
      <path d="M66 47 L57 60 M134 47 L143 60" stroke="#26252E" strokeWidth="2.2" strokeLinecap="round" />
      <ellipse cx="81" cy="47" rx="15" ry="7.8" fill={lens} stroke="#4A4660" strokeWidth="1.6" transform="rotate(-6 81 47)" />
      <ellipse cx="119" cy="47" rx="15" ry="7.8" fill={lens} stroke="#4A4660" strokeWidth="1.6" transform="rotate(6 119 47)" />
      <path d="M95.5 45.5 Q100 42.5 104.5 45.5" stroke="#2E2D38" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M72 44.5 Q78 41.5 85 42.5 M110 42.5 Q117 41.5 123 44" stroke="#fff" strokeOpacity="0.85" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <circle cx="89" cy="50" r="1.4" fill="#fff" fillOpacity="0.85" />
      <circle cx="127" cy="50" r="1.4" fill="#fff" fillOpacity="0.85" />
    </g>
  );
}
