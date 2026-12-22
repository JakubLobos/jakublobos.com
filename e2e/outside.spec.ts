import { expect, gotoLocale, test, type Locale } from './fixtures.ts';

const EXPECTED: Record<Locale, { heading: string; captions: string[] }> = {
  en: { heading: 'I like to travel', captions: ['MADEIRA', 'ICELAND', 'JAPAN'] },
  pl: { heading: 'Lubię podróżować', captions: ['MADERA', 'ISLANDIA', 'JAPONIA'] },
};

test.describe('@outside travel photos', () => {
  test.use({ locale: 'en-US' });

  for (const locale of ['en', 'pl'] as const) {
    test(`${locale}: heading, captioned photos and loaded images`, async ({ page }) => {
      await gotoLocale(page, locale);
      const section = page.locator('section#outside');
      await expect(section.getByRole('heading', { level: 2 })).toHaveText(EXPECTED[locale].heading);

      const figures = section.locator('figure');
      await expect(figures).toHaveCount(3);
      await expect(figures.locator('figcaption')).toHaveText(EXPECTED[locale].captions);

      for (const figure of await figures.all()) {
        const img = figure.locator('img');
        await expect(img).toHaveAttribute('alt', /\S/);
        await img.scrollIntoViewIfNeeded();
        await expect
          .poll(() => img.evaluate((el: HTMLImageElement) => (el.complete ? el.naturalWidth : 0)))
          .toBeGreaterThan(0);
      }
    });
  }
});
