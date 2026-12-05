import { Brilliant, HeartGem } from '../gems';
import { GOLD, GOLD_DEEP, type CrownArt } from '../parts';

/** Her signature crown: a heart-shaped front gem (in her gem colour) with brilliant diamond accents on every point. */
export const heartDiamond: CrownArt = {
  id: 'heart-diamond',
  name: 'Heart & Diamond Crown',
  defaultGem: 'ruby',
  Art: ({ gem }) => (
    <g>
      {/* five points, the middle one cradling the heart */}
      <path
        d="M72 48 L74 30 L84 39 L90 24 L100 36 L110 24 L116 39 L126 30 L128 48 Q100 41 72 48 Z"
        fill={GOLD}
        stroke={GOLD_DEEP}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path d="M78 44 Q100 38 122 44" fill="none" stroke="#FFF1C9" strokeOpacity="0.7" strokeWidth="1" />
      {/* band */}
      <path d="M71 52 L71 45 Q100 38 129 45 L129 52 Q100 45 71 52 Z" fill={GOLD} stroke={GOLD_DEEP} strokeWidth="1" strokeLinejoin="round" />
      {/* diamond accents: on the points and along the band */}
      <Brilliant x={74} y={29} r={2.4} glint={false} />
      <Brilliant x={90} y={23} r={2.4} glint={false} />
      <Brilliant x={110} y={23} r={2.4} glint={false} />
      <Brilliant x={126} y={29} r={2.4} glint={false} />
      {[80, 88, 112, 120].map((x) => (
        <Brilliant key={x} x={x} y={47.4} r={1.5} glint={false} />
      ))}
      {/* the heart */}
      <HeartGem x={100} y={36} s={7.2} fill={gem} />
      <Brilliant x={100} y={47} r={2} />
    </g>
  ),
};
