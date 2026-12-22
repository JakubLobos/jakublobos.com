import { test as plain } from '@playwright/test';
import { expect, gotoLocale, test, type Locale } from './fixtures.ts';

const CHAPTERS = ['Archon', 'Vitresoft', 'Fundacja Peryskop', 'WSB-NLU'];

const HEADINGS: Record<Locale, string> = { en: 'Where I work', pl: 'Gdzie pracuję' };

const LINKS: Record<Locale, readonly { name: string; href: string }[]> = {
  en: [
    { name: 'archon.pl', href: 'https://archon.pl/' },
    { name: 'craftserve.com', href: 'https://craftserve.com/' },
    { name: 'fundacjaperyskop.org', href: 'https://fundacjaperyskop.org/' },
    { name: 'wsb-nlu.edu.pl', href: 'https://wsb-nlu.edu.pl/' },
    {
      name: 'Web app code',
      href: 'https://github.com/fundacja-peryskop/MentalHealthCharity-front-v2',
    },
    { name: 'UI library code', href: 'https://github.com/fundacja-peryskop/ui' },
  ],
  pl: [
    { name: 'archon.pl', href: 'https://archon.pl/' },
    {
      name: 'Kod aplikacji webowej',
      href: 'https://github.com/fundacja-peryskop/MentalHealthCharity-front-v2',
    },
    { name: 'Kod biblioteki UI', href: 'https://github.com/fundacja-peryskop/ui' },
  ],
};

const REPOS: Record<Locale, { webApp: string; uiLibrary: string }> = {
  en: { webApp: 'Web app code', uiLibrary: 'UI library code' },
  pl: { webApp: 'Kod aplikacji webowej', uiLibrary: 'Kod biblioteki UI' },
};

test.describe('@experience chapters', () => {
  test.use({ locale: 'en-US' });

  for (const locale of ['en', 'pl'] as const) {
    test(`${locale}: the section, every chapter and the external links`, async ({ page }) => {
      await gotoLocale(page, locale);
      const section = page.locator('#experience');
      await expect(
        section.getByRole('heading', { level: 2, name: HEADINGS[locale] }),
      ).toBeVisible();
      for (const name of CHAPTERS) {
        await expect(section.getByRole('heading', { level: 3, name, exact: true })).toBeAttached();
      }
      for (const { name, href } of LINKS[locale]) {
        const link = section.getByRole('link', { name, exact: true });
        await expect(link).toHaveAttribute('href', href);
        await expect(link).toHaveAttribute('rel', /noopener/);
      }
      // The web app repo belongs to the whole Peryskop chapter, the UI library repo to its feature.
      const peryskop = section.locator('article', { has: page.locator('#experience-peryskop') });
      await expect(
        peryskop.locator('.chapter-head').getByRole('link', { name: REPOS[locale].webApp }),
      ).toBeAttached();
      await expect(
        peryskop
          .locator('[data-feature="match"]')
          .getByRole('link', { name: REPOS[locale].uiLibrary }),
      ).toBeAttached();
    });
  }

  test('the chapter stage takes the shape of the feature in view', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'chromium-desktop', 'the sticky stage is desktop only');
    await gotoLocale(page, 'en');
    const stage = page.locator('#experience [data-slot="vitresoft"]');
    // Centred, the feature has passed the switch line at 62 % of the viewport height.
    await page
      .getByRole('heading', { level: 4, name: 'Item shop builder' })
      .locator('..')
      .evaluate((feature) => {
        feature.scrollIntoView({ block: 'center' });
      });
    await expect(stage).toHaveAttribute('data-active', 'shop');
  });

  test('a focused link is never faded', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'chromium-desktop', 'features only fade on desktop');
    await gotoLocale(page, 'en');
    // The chat feature is in view, so the UI library feature below it is faded.
    await page
      .getByRole('heading', { level: 4, name: 'Real-time support chat' })
      .locator('..')
      .evaluate((feature) => {
        feature.scrollIntoView({ block: 'center' });
      });
    const link = page.getByRole('link', { name: 'UI library code', exact: true });
    const feature = page.locator('#experience [data-feature="match"]');
    await expect(feature).not.toHaveAttribute('data-current');
    await link.evaluate((el) => {
      el.focus({ preventScroll: true });
    });
    await expect(link).toBeFocused();
    await expect(feature).toHaveCSS('opacity', '1');
  });
});

// Without JavaScript the fixtures' page guards cannot run, so this uses the plain test.
plain.describe('@experience @nojs', () => {
  plain.use({ javaScriptEnabled: false, locale: 'en-US' });

  plain('every feature is readable without JavaScript', async ({ page }, testInfo) => {
    plain.skip(testInfo.project.name !== 'chromium-desktop', 'static HTML, one engine is enough');
    await page.goto('/');
    const features = page.locator('#experience h4');
    await expect(features).toHaveCount(11);
    for (const feature of await features.all()) {
      await feature.scrollIntoViewIfNeeded();
      await expect(feature).toBeVisible();
      await expect(feature.locator('..')).toHaveCSS('opacity', '1');
    }
  });
});
