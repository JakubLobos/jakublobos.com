import { test as plain } from '@playwright/test';
import { skillName, skillRings } from '../apps/web/src/content/skills.ts';
import { expect, gotoLocale, test, type Locale } from './fixtures.ts';

const HEADINGS: Record<Locale, string> = {
  en: 'Everything orbits the user',
  pl: 'Wszystko krąży wokół użytkownika',
};

const namesIn = (locale: Locale): string[] =>
  skillRings.flat().map((skill) => skillName(skill, locale));

test.describe('@skills', () => {
  for (const locale of ['en', 'pl'] as const) {
    test(`${locale}: the heading and one list of every skill`, async ({ page }) => {
      await gotoLocale(page, locale);
      const section = page.locator('#skills');
      await expect(section.getByRole('heading', { level: 2 })).toHaveText(HEADINGS[locale]);
      // The orbit and the curved text are aria-hidden, so the list is the only copy in the tree.
      await expect(section.getByRole('listitem')).toHaveText(namesIn(locale));
    });
  }
});

plain.describe('@skills @nojs', () => {
  plain.use({ javaScriptEnabled: false });

  plain('the list is there without JavaScript', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#skills').getByRole('listitem')).toHaveText(namesIn('en'));
  });
});
