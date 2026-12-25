import { expect, gotoLocale, test, type Locale } from './fixtures.ts';
import { SITE } from './ports.ts';

const LOCALES: readonly Locale[] = ['en', 'pl'];
const ANIMATED_IMAGE = `${SITE}/og/og-animation-v3.gif`;
const STATIC_IMAGE = `${SITE}/og/og-static-v3.jpg`;

test.describe('@i18n head metadata', () => {
  test.use({ locale: 'en-US' });

  for (const locale of LOCALES) {
    test(`${locale}: lang, title, hreflang and OG images are set`, async ({ page }) => {
      await gotoLocale(page, locale);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page).toHaveTitle(/\S/);
      // OGP structured properties describe the og:image before them, so the order carries meaning.
      const imageTags = await page
        .locator('meta[property^="og:image"]')
        .evaluateAll((tags) =>
          tags.map((tag) => [tag.getAttribute('property'), tag.getAttribute('content')]),
        );
      expect(imageTags).toEqual([
        ['og:image', ANIMATED_IMAGE],
        ['og:image:type', 'image/gif'],
        ['og:image:width', '1200'],
        ['og:image:height', '630'],
        ['og:image:alt', expect.stringMatching(/\S/)],
        ['og:image', STATIC_IMAGE],
        ['og:image:type', 'image/jpeg'],
        ['og:image:width', '1200'],
        ['og:image:height', '630'],
        ['og:image:alt', expect.stringMatching(/\S/)],
      ]);
      await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
        'content',
        STATIC_IMAGE,
      );
      await expect(page.locator('meta[name="twitter:image:alt"]')).toHaveAttribute('content', /\S/);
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

  // Checks the file signature, not Content-Type: the Node edge emulator has no GIF or JPEG type.
  test('both share images are served', async ({ request }) => {
    for (const { url, signature } of [
      { url: ANIMATED_IMAGE, signature: Buffer.from('GIF89a') },
      { url: STATIC_IMAGE, signature: Buffer.from([0xff, 0xd8, 0xff]) },
    ]) {
      const response = await request.get(url);
      expect(response.status(), url).toBe(200);
      expect((await response.body()).subarray(0, signature.length), url).toEqual(signature);
    }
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
