import type { Locale } from '@portfolio/contracts';
import type { ImageMetadata } from 'astro';
import iceland from '../assets/outside/iceland.jpg';
import japan from '../assets/outside/japan.jpg';
import madeira from '../assets/outside/madeira.jpg';
import { polishTypography } from '../lib/pl-typography.ts';

type Localized = Record<Locale, string>;

export interface OutsidePhoto {
  id: 'madeira' | 'iceland' | 'japan';
  src: ImageMetadata;
  alt: Localized;
  /** The place, upper-cased here so Polish keeps its exact letters. */
  caption: Localized;
  /** The rendered width of this photo's collage slot. */
  sizes: string;
}

// PL texts are drafts pending owner review (D-02). Outside.astro places each photo by its id:
// Madeira is the landscape (4:3), Iceland and Japan the portraits (3:4).
const rawPhotos: readonly OutsidePhoto[] = [
  {
    id: 'madeira',
    src: madeira,
    alt: {
      en: 'Green mountain ridges above the ocean on Madeira',
      pl: 'Zielone górskie grzbiety nad oceanem na Maderze',
    },
    caption: { en: 'MADEIRA', pl: 'MADERA' },
    sizes: '(min-width: 1200px) 370px, (min-width: 760px) 30vw, 80vw',
  },
  {
    id: 'iceland',
    src: iceland,
    alt: {
      en: 'A car with a rooftop tent by a lake under a grey Icelandic sky',
      pl: 'Samochód z namiotem dachowym nad jeziorem pod szarym islandzkim niebem',
    },
    caption: { en: 'ICELAND', pl: 'ISLANDIA' },
    sizes: '(min-width: 1200px) 190px, (min-width: 760px) 16vw, 45vw',
  },
  {
    id: 'japan',
    src: japan,
    alt: {
      en: 'Jakub holding a tray of street food on a busy, neon-lit street in Japan',
      pl: 'Jakub z tacką ulicznego jedzenia na zatłoczonej, pełnej neonów ulicy w Japonii',
    },
    caption: { en: 'JAPAN', pl: 'JAPONIA' },
    sizes: '(min-width: 1200px) 240px, (min-width: 760px) 20vw, 45vw',
  },
];

export const outsidePhotos: readonly OutsidePhoto[] = rawPhotos.map((photo) => ({
  ...photo,
  alt: { ...photo.alt, pl: polishTypography(photo.alt.pl) },
}));
