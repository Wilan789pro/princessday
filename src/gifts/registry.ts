import type { ComponentType } from 'react';
import { lazy } from '../utils/chunks';
import type { Gift, Realm } from '../content/gifts';

/** What every gift body receives from the GiftFrame. */
export interface GiftBodyProps {
  gift: Gift;
  realm: Realm;
  reduced: boolean;
  /** Open another gift in place (e.g. the egg's "Hatch it" → Design Your Dragon). */
  onOpenGift: (id: string) => void;
  /** Close the gift and return to where it was opened from. */
  onClose?: () => void;
  /** Report the gift's main moment: the next step of the journey opens. */
  onMoment?: () => void;
}

type Body = ComponentType<GiftBodyProps>;

/**
 * Every gift's body, each its own lazy chunk – loaded only when it is opened.
 * (`lazy` from utils/chunks: a failed chunk reloads once, else shows a gentle "Try again".)
 * A gift id missing here shows the GiftFrame's placeholder.
 */
export const GIFT_BODIES: Partial<Record<string, Body>> = {
  // ⭐ I Her Kingdom
  'royal-cake': lazy(() => import('./kingdom/RoyalCake')),
  'royal-atelier': lazy(() => import('../components/Atelier/Atelier')),
  'royal-letter': lazy(() => import('./heart/RoyalLetter')),
  // ⭐ II Her Heart
  'star-jar': lazy(() => import('./heart/StarJar')),
  'open-when': lazy(() => import('./heart/OpenWhen')),
  // ⭐ III Her Dragon
  'dragon-egg': lazy(() => import('./dragons/DragonEgg')),
  'design-dragon': lazy(() => import('./dragons/DesignDragon')),
  'feed-grow': lazy(() => import('./dragons/FeedGrow')),
  'dragon-flight': lazy(() => import('./dragons/Flight')),
  dracarys: lazy(() => import('./dragons/Lanterns')),
  // ⭐ IV The Lounge
  'listening-lounge': lazy(() => import('./lounge/ListeningLounge')),
  'bracelet-studio': lazy(() => import('./lounge/BraceletStudio')),
  // ⭐ V THE 25th STAR
  'the-25th-star': lazy(() => import('./finale/The25thStar')),
};
