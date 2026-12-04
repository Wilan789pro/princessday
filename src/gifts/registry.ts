import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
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
}

type Body = LazyExoticComponent<ComponentType<GiftBodyProps>>;

/**
 * Every gift's body, each its own lazy chunk – loaded only when it is opened.
 * A gift id missing here shows the GiftFrame's placeholder.
 */
export const GIFT_BODIES: Partial<Record<string, Body>> = {
  // ⭐ 1 Her Kingdom
  'royal-cake': lazy(() => import('./kingdom/RoyalCake')),
  'royal-atelier': lazy(() => import('../components/Atelier/Atelier')),
  // ⭐ 2 The Lounge
  'listening-lounge': lazy(() => import('./lounge/ListeningLounge')),
  'bracelet-studio': lazy(() => import('./lounge/BraceletStudio')),
  // ⭐ 3 Her Dragon
  'dragon-egg': lazy(() => import('./dragons/DragonEgg')),
  'design-dragon': lazy(() => import('./dragons/DesignDragon')),
  dracarys: lazy(() => import('./dragons/Lanterns')),
  // ⭐ 4 The Heart
  'royal-letter': lazy(() => import('./heart/RoyalLetter')),
  'sweetest-surprise': lazy(() => import('./heart/SweetestSurprise')),
  'next-chapter': lazy(() => import('./heart/NextChapter')),
  // ⭐ 5 THE 25th STAR
  'the-25th-star': lazy(() => import('./finale/The25thStar')),
};
