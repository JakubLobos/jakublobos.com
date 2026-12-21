import type { Locale } from '@portfolio/contracts';

/** Product names stay in English in every locale; the few practices get a translation. */
export type SkillName = string | Readonly<Record<Locale, string>>;

/**
 * Three rings around the user, closest first: the everyday craft, how it ships, how it stays
 * solid. One list on every screen size (owner, 2026-12-21).
 */
export const skillRings: readonly (readonly SkillName[])[] = [
  ['React', 'TypeScript', 'UI/UX', 'Figma', 'AI'],
  ['Next.js', 'Astro', 'Ruby on Rails', 'Tailwind', 'Redux Toolkit', 'TanStack', 'WebSocket'],
  [
    'Jest',
    'Vitest',
    'Testing Library',
    'Storybook',
    // PL is a draft pending owner review.
    { en: 'A/B Testing', pl: 'Testy A/B' },
    'Git',
    'GitHub Packages',
  ],
];

export function skillName(skill: SkillName, locale: Locale): string {
  return typeof skill === 'string' ? skill : skill[locale];
}
