import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { Gift, Realm } from '../content/gifts';

/** What every gift body receives from the GiftFrame. */
export interface GiftBodyProps {
  gift: Gift;
  realm: Realm;
  reduced: boolean;
  /** Open another gift in place (e.g. the Portrait's "Change her look" → the Atelier). */
  onOpenGift: (id: string) => void;
  /** Close the gift and return to the Constellation. */
  onClose?: () => void;
}

type Body = LazyExoticComponent<ComponentType<GiftBodyProps>>;

/**
 * Every gift's body, each its own lazy chunk – loaded only when its star is
 * opened. A gift id missing here shows the GiftFrame's placeholder.
 */
export const GIFT_BODIES: Partial<Record<string, Body>> = {
  'royal-cake': lazy(() => import('./castle/RoyalCake')),
  'royal-letter': lazy(() => import('./castle/RoyalLetter')),
  'royal-atelier': lazy(() => import('../components/Atelier/Atelier')),
  'royal-portrait': lazy(() => import('./castle/RoyalPortrait')),
  'legend-begins': lazy(() => import('./castle/LegendBegins')),
  'patisserie-door': lazy(() => import('./patisserie/PatisserieDoor')),
  'dessert-atelier': lazy(() => import('./patisserie/DessertAtelier')),
  grimoire: lazy(() => import('./patisserie/Grimoire')),
  'afternoon-tea': lazy(() => import('./patisserie/AfternoonTea')),
  'sweetest-surprise': lazy(() => import('./patisserie/SweetestSurprise')),
  'future-passport': lazy(() => import('./world/FuturePassport')),
  'thailand-chapter': lazy(() => import('./world/ThailandChapter')),
  'dream-experiences': lazy(() => import('./world/DreamExperiences')),
  'travel-journal': lazy(() => import('./world/TravelJournal')),
  'next-chapter': lazy(() => import('./world/NextChapter')),
  'listening-lounge': lazy(() => import('./starlight/ListeningLounge')),
  'midnight-mixtape': lazy(() => import('./starlight/MidnightMixtape')),
  'bracelet-studio': lazy(() => import('./starlight/BraceletStudio')),
  'time-capsule': lazy(() => import('./starlight/TimeCapsule')),
  'the-25th-star': lazy(() => import('./starlight/The25thStar')),
  'dragon-egg': lazy(() => import('./dragons/DragonEgg')),
  'design-dragon': lazy(() => import('./dragons/DesignDragon')),
  dracarys: lazy(() => import('./dragons/Dracarys')),
  'dragon-companion': lazy(() => import('./dragons/DragonCompanion')),
  'starlit-flight': lazy(() => import('./dragons/StarlitFlight')),
};
