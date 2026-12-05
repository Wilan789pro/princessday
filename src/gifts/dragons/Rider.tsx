import type { ReactElement } from 'react';
import type { AvatarConfig } from '../../avatar/config';
import { LIKENESS } from '../../avatar/likeness';
import { PrincessAvatar } from '../../components/Avatar/PrincessAvatar';
import { SEAT } from './GrownDragon';

/**
 * ❤️💎 Princess Prism 💎❤️™ in the saddle: her saved Atelier look, seated (her
 * hips at 100,245 in the avatar's 200 × 300 frame), her hair streaming back in
 * the wind, her front hand on the saddle's handle. Drawn in the flying
 * dragon's coordinates (pass it as the GrownDragon's children).
 */
export function Rider({ look, scale = 0.3, live = false }: { look: AvatarConfig; scale?: number; live?: boolean }): ReactElement {
  return (
    <g transform={`translate(${SEAT[0] - 100 * scale} ${SEAT[1] - 245 * scale}) scale(${scale})`}>
      {/* hair flowing back, behind her (in the avatar's own frame) */}
      <g className={live ? 'gd-hair' : undefined} style={{ transformOrigin: '88px 70px' }}>
        <path
          d="M104 48 C74 40 44 52 14 50 C-10 48 -30 58 -52 52 C-38 66 -14 70 6 72 C-16 80 -36 92 -58 92 C-34 106 -6 100 18 94 C-2 106 -18 122 -38 128 C-10 134 20 120 44 108 C64 100 86 104 100 112 Z"
          fill={LIKENESS.hair}
        />
        <path d="M80 54 C56 52 30 60 0 60 M70 78 C46 82 22 86 -8 86 M64 98 C46 104 28 114 4 120" fill="none" stroke={LIKENESS.hairSheen} strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      </g>
      <PrincessAvatar config={look} pose="seated" size={300} />
    </g>
  );
}
