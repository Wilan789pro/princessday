import { GOLD, type CrownArt } from '../parts';

const FLOWERS: [number, number, number][] = [
  [72, 47, 4.2],
  [85, 41, 5],
  [100, 38, 6],
  [115, 41, 5],
  [128, 47, 4.2],
];

/** A circlet of little flowers resting on her hair. */
export const circletFloral: CrownArt = {
  id: 'circlet-floral',
  name: 'Floral circlet',
  defaultGem: 'rose-quartz',
  Art: ({ gem }) => (
    <g>
      <path d="M64 52 Q100 30 136 52" fill="none" stroke="#7FA86E" strokeWidth="2.2" strokeLinecap="round" />
      {[78, 92, 108, 122].map((x, i) => (
        <path key={i} d={`M${x} ${i % 2 ? 40 : 44} q4 -5 8 -1 q-4 4 -8 1 Z`} fill="#7FA86E" />
      ))}
      {FLOWERS.map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy={-r * 0.62} rx={r * 0.42} ry={r * 0.62} fill={gem} transform={`rotate(${a})`} />
          ))}
          <circle r={r * 0.34} fill={GOLD} />
        </g>
      ))}
    </g>
  ),
};
