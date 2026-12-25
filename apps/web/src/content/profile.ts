import type { Locale } from '@portfolio/contracts';

// No phone number here: it is revealed only by the API after a bot check (ADR-0015).
export const profile = {
  name: 'Jakub Łobos',
  /** Spellings people search for; structured data only, never shown on the page. */
  alternateNames: ['Jakub Lobos'],
  role: { en: 'Software Engineer', pl: 'Software Engineer' } satisfies Record<Locale, string>,
  city: 'Kraków',
  /** ISO 3166-1 alpha-2 (structured data). */
  countryCode: 'PL',
  /** The current employer (structured data); content/profile.test.ts keeps it in step with experience.ts. */
  employer: { name: 'Archon', url: 'https://archon.pl/' },
  email: 'hello@jakublobos.com',
  github: { handle: 'JakubLobos', url: 'https://github.com/JakubLobos' },
  linkedin: { handle: 'jakubłobos', url: 'https://www.linkedin.com/in/jakub%C5%82obos/' },
  /** BCP 47 codes of the languages spoken (structured data). */
  languageCodes: ['pl', 'en'],
} as const;
