import { expect, gotoLocale, test, type Locale } from './fixtures.ts';

const COPY: Record<Locale, { title: string; contact: string; resume: string }> = {
  en: {
    title: 'Engineering centered around the user',
    contact: 'Reach me out',
    resume: 'Get my resume',
  },
  pl: {
    title: 'Inżynieria skupiona wokół użytkownika',
    contact: 'Napisz do mnie',
    resume: 'Pobierz moje CV',
  },
};

test.describe('@hero', () => {
  for (const locale of ['en', 'pl'] as const) {
    test(`${locale}: the title and both calls to action`, async ({ page }) => {
      const copy = COPY[locale];
      await gotoLocale(page, locale);
      const hero = page.locator('#hero');
      // The arc is aria-hidden, so the h1 is the only copy of the title in the tree.
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title);
      await expect(hero.getByRole('link', { name: copy.contact })).toHaveAttribute(
        'href',
        '#contact',
      );
      await expect(hero.getByRole('button', { name: copy.resume })).toBeVisible();
    });
  }
});
