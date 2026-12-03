import { useState } from 'react';
import { DEFAULT_AVATAR, type AvatarAnimation } from '../../avatar/config';
import { giftCopy } from '../../content/gifts';
import { PrincessAvatar } from '../Avatar/PrincessAvatar';

/**
 * THE ROYAL ATELIER (gift 3) – for now: her princess in the casual outfit,
 * so the likeness can be reviewed on a phone. The dress-up atelier itself
 * comes later; the gift stays a placeholder. Loaded lazily from GiftFrame.
 */
export default function AtelierPreview() {
  const [anim, setAnim] = useState<AvatarAnimation>('idle');
  const [replay, setReplay] = useState(0);
  const play = (a: AvatarAnimation) => {
    setAnim(a);
    setReplay((n) => n + 1);
  };
  const p = giftCopy.placeholder;

  return (
    <div className="gift__placeholder gift__placeholder--workshop gift__atelier">
      <PrincessAvatar config={DEFAULT_AVATAR} animation={anim} replay={replay} onAnimationEnd={() => setAnim('idle')} size={260} glow />
      <div className="gift__avatar-actions">
        <button type="button" className="btn btn--ghost btn--small" onClick={() => play('wave')}>
          Wave
        </button>
        <button type="button" className="btn btn--gold btn--small" onClick={() => play('celebrate')}>
          Celebrate
        </button>
      </div>
      <p className="gift__ph-lead serif">{p.centrepiece}</p>
      <p className="gift__ph-sub">{p.centrepieceSub}</p>
    </div>
  );
}
