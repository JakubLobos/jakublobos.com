import { expect, expectNoA11yViolations, gotoLocale, test, type Locale } from './fixtures.ts';

const LOCALES: readonly Locale[] = ['en', 'pl'];

// Animations make axe's contrast sampling flaky; motion has its own specs.
test.use({ reducedMotion: 'reduce' });

test.describe('privacy policy', () => {
  for (const locale of LOCALES) {
    test(`${locale}: one h1, headings in order`, async ({ page }) => {
      await gotoLocale(page, locale, '/privacy');

      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      const levels = await page
        .locator('main :is(h1, h2)')
        .evaluateAll((headings) => headings.map((heading) => Number(heading.tagName.slice(1))));
      expect(levels[0]).toBe(1);
      levels.forEach((level, index) => {
        // A heading may go at most one level deeper than the one before it.
        if (index > 0) expect(level - (levels[index - 1] ?? 0)).toBeLessThanOrEqual(1);
      });
      expect(levels).toContain(2);
      await expectNoA11yViolations(page);
    });
  }

  // Same shape in both languages: a guard against EN and PL drifting apart.
  const DATA_TABLE: Record<Locale, { name: string; ga4: string; posthog: string }> = {
    en: {
      name: 'Personal data processed on this site',
      ga4: 'Visit statistics (Google Analytics 4)',
      posthog: 'PostHog product analytics',
    },
    pl: {
      name: 'Dane osobowe przetwarzane na tej stronie',
      ga4: 'Statystyki odwiedzin (Google Analytics 4)',
      posthog: 'Analityka produktowa PostHog',
    },
  };

  for (const locale of LOCALES) {
    test(`${locale}: the data table lists every data category and its columns`, async ({
      page,
    }) => {
      await gotoLocale(page, locale, '/privacy');
      const expected = DATA_TABLE[locale];
      const table = page.getByRole('region', { name: expected.name });
      await expect(table.getByRole('columnheader')).toHaveCount(5);
      // Header row + 7 processings; storage entries live in the cookies table only.
      await expect(table.getByRole('row')).toHaveCount(8);
      await expect(table.getByText(expected.ga4)).toBeVisible();
      await expect(table.getByText(expected.posthog)).toBeVisible();
    });
  }

  for (const locale of LOCALES) {
    test(`${locale}: the tables scroll inside their box, never the page, at 390 px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await gotoLocale(page, locale, '/privacy');
      const regions = page.locator('main [role="region"]');
      await expect(regions).toHaveCount(2);
      for (const region of await regions.all()) {
        const box = await region.boundingBox();
        expect(box).not.toBeNull();
        expect((box?.x ?? -1) >= 0).toBe(true);
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390);
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test('the language switcher swaps between /privacy and /pl/privacy', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'the header switcher is replaced by the menu dialog on narrow screens');
    await gotoLocale(page, 'en', '/privacy');
    await expect(page).toHaveTitle('Privacy policy — Jakub Łobos');
    await page.locator('header').getByRole('link', { name: /PL/ }).click();
    await expect(page).toHaveURL('/pl/privacy');
    await expect(page).toHaveTitle('Polityka prywatności — Jakub Łobos');

    await page.locator('header').getByRole('link', { name: /EN/ }).click();
    await expect(page).toHaveURL('/privacy');
  });
});

test.describe('404 page', () => {
  test.use({ ignoredConsoleErrors: [/status of 404/] });

  const HOME: Record<Locale, string> = { en: '/', pl: '/pl' };
  const LINKS: Record<Locale, { title: string; home: string; experience: string }> = {
    en: { title: 'Oops — nothing here', home: 'Take me home', experience: 'See my experience' },
    pl: {
      title: 'Ups — nic tu nie ma',
      home: 'Wróć na stronę główną',
      experience: 'Zobacz moje doświadczenie',
    },
  };

  for (const locale of LOCALES) {
    test(`${locale}: has its title and both links`, async ({ page }) => {
      await gotoLocale(page, locale, '/no/such/page');
      const main = page.locator('main');
      const expected = LINKS[locale];
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(expected.title);
      await expect(main.getByRole('link', { name: expected.home })).toHaveAttribute(
        'href',
        HOME[locale],
      );
      await expect(main.getByRole('link', { name: expected.experience })).toHaveAttribute(
        'href',
        `${HOME[locale]}#experience`,
      );
    });
  }

  for (const locale of LOCALES) {
    test(`${locale}: is noindex, accessible, and links home`, async ({ page }) => {
      // A nested path proves the page needs no relative URLs to render.
      const response = await gotoLocale(page, locale, '/no/such/page');
      expect(response.status()).toBe(404);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expectNoA11yViolations(page);

      await page.locator('main').getByRole('link').first().click();
      await expect(page).toHaveURL(HOME[locale]);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
    });
  }

  test('the switcher on a 404 leads to the other language’s home page', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'the header switcher is replaced by the menu dialog on narrow screens');
    await gotoLocale(page, 'en', '/nope');
    await page.locator('header').getByRole('link', { name: /PL/ }).click();
    await expect(page).toHaveURL('/pl');

    await gotoLocale(page, 'pl', '/nope');
    await page.locator('header').getByRole('link', { name: /EN/ }).click();
    await expect(page).toHaveURL('/');
  });
});
