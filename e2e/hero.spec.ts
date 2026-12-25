import { expect, gotoLocale, test, type Locale } from './fixtures.ts';

const COPY: Record<Locale, { heading: string; tagline: string; contact: string; resume: string }> =
  {
    en: {
      heading: 'JAKUB ŁOBOS · SOFTWARE ENGINEER · WEB APPLICATIONS · KRAKÓW',
      tagline: 'Engineering centered around the user',
      contact: 'Reach me out',
      resume: 'Get my resume',
    },
    pl: {
      heading: 'JAKUB ŁOBOS · SOFTWARE ENGINEER · APLIKACJE WEBOWE · KRAKÓW',
      tagline: 'Inżynieria skupiona wokół użytkownika',
      contact: 'Napisz do mnie',
      resume: 'Pobierz moje CV',
    },
  };

test.describe('@hero', () => {
  for (const locale of ['en', 'pl'] as const) {
    test(`${locale}: the heading, the tagline and both calls to action`, async ({ page }) => {
      const copy = COPY[locale];
      await gotoLocale(page, locale);
      const hero = page.locator('#hero');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.heading);
      // The arc is aria-hidden, so a visually hidden paragraph is its only copy in the tree.
      await expect(hero.getByRole('paragraph').filter({ hasText: copy.tagline })).toHaveCount(1);
      await expect(hero.getByRole('link', { name: copy.contact })).toHaveAttribute(
        'href',
        '#contact',
      );
      await expect(hero.getByRole('button', { name: copy.resume })).toBeVisible();
    });
  }
});
