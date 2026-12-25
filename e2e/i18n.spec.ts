import { expect, gotoLocale, test, type Locale } from './fixtures.ts';
import { SITE } from './ports.ts';

const LOCALES: readonly Locale[] = ['en', 'pl'];
const SHARE_IMAGE = `${SITE}/og/og-animation-v3.gif`;

test.describe('@i18n head metadata', () => {
  test.use({ locale: 'en-US' });

  for (const locale of LOCALES) {
    test(`${locale}: lang, title, hreflang and OG image are set`, async ({ page }) => {
      await gotoLocale(page, locale);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page).toHaveTitle(/\S/);
      // Exactly one image: Discord shows every og:image (and a differing twitter:image) separately.
      const imageTags = await page
        .locator('meta[property^="og:image"], meta[name^="twitter:image"]')
        .evaluateAll((tags) =>
          tags.map((tag) => [
            tag.getAttribute('property') ?? tag.getAttribute('name'),
            tag.getAttribute('content'),
          ]),
        );
      expect(imageTags).toEqual([
        ['og:image', SHARE_IMAGE],
        ['og:image:type', 'image/gif'],
        ['og:image:width', '1200'],
        ['og:image:height', '630'],
        ['og:image:alt', expect.stringMatching(/\S/)],
      ]);
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
        'href',
        `${SITE}/`,
      );
      await expect(page.locator('link[rel="alternate"][hreflang="pl"]')).toHaveAttribute(
        'href',
        `${SITE}/pl`,
      );
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
        'href',
        `${SITE}/`,
      );
    });
  }

  // Checks the file signature, not Content-Type: the Node edge emulator has no GIF type.
  test('the share image is served', async ({ request }) => {
    const response = await request.get(SHARE_IMAGE);
    expect(response.status()).toBe(200);
    expect((await response.body()).subarray(0, 6).toString('latin1')).toBe('GIF89a');
  });

  test('the two locales have different titles', async ({ page }) => {
    await gotoLocale(page, 'en');
    const english = await page.title();
    await gotoLocale(page, 'pl');
    expect(await page.title()).not.toBe(english);
  });
});

test.describe('@i18n Polish 404', () => {
  // Browsers log the 404 status of the document itself as a console error.
  test.use({ ignoredConsoleErrors: [/status of 404/] });

  test('/pl/missing shows the Polish 404', async ({ page }) => {
    const response = await page.goto('/pl/missing');
    expect(response?.status()).toBe(404);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  });
});

test.describe('@i18n switcher', () => {
  test.use({ locale: 'pl-PL' });

  test('a Polish browser lands on /pl; choosing EN sticks on reload of /', async ({
    page,
    browserName,
    isMobile,
  }) => {
    test.skip(isMobile, 'the header switcher is replaced by the menu dialog on narrow screens');
    test.skip(browserName === 'webkit', 'WebKit refuses Secure cookies on http://localhost');
    await page.goto('/');
    await expect(page).toHaveURL('/pl');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');

    await page.locator('header').getByRole('link', { name: /EN/ }).click();
    await expect(page).toHaveURL('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.reload();
    await expect(page).toHaveURL('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});
