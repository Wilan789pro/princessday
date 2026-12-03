import { SILVER, SILVER_DEEP, type CrownArt } from '../parts';

/** A slim silver diadem with a crescent moon cradling a gem. */
export const crescentDiadem: CrownArt = {
  id: 'crescent-diadem',
  name: 'Crescent diadem',
  defaultGem: 'amethyst',
  Art: ({ gem }) => (
    <g>
      <path d="M70 49 Q100 36 130 49 L129 53 Q100 41 71 53 Z" fill={SILVER} stroke={SILVER_DEEP} strokeWidth="0.8" />
      {/* the crescent opens upwards; the gem sits in its curve */}
      <path d="M87 21 A13 13 0 0 0 113 21 A15 15 0 0 1 87 21 Z" fill={SILVER} stroke={SILVER_DEEP} strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M100 33 L100 45" stroke={SILVER} strokeWidth="2.4" />
      <circle cx="100" cy="23" r="4.2" fill={gem} stroke={SILVER_DEEP} strokeWidth="0.8" />
      <circle cx="98.6" cy="21.6" r="1.2" fill="#fff" fillOpacity="0.85" />
      {[
        [80, 44],
        [120, 44],
      ].map(([x, y]) => (
        <g key={x}>
          <path d={`M${x} ${y - 3} L${x + 2} ${y} L${x} ${y + 3.2} L${x - 2} ${y} Z`} fill={gem} />
        </g>
      ))}
      <circle cx="90" cy="43.4" r="1.2" fill="#fff" />
      <circle cx="110" cy="43.4" r="1.2" fill="#fff" />
    </g>
  ),
};
