import { expect, gotoLocale, test } from './fixtures.ts';

test.use({ reducedMotion: 'reduce', locale: 'en-US' });

const ADDRESS = 'hello@jakublobos.com';

test.describe('@copy-email', () => {
  // Playwright grants clipboard permissions in Chromium only.
  test.beforeEach(async ({ context, browserName }) => {
    test.skip(browserName !== 'chromium', 'clipboard permissions are Chromium-only in Playwright');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  });

  test('activating an email link copies the address and announces it', async ({ page }) => {
    await gotoLocale(page, 'en');
    const link = page.locator('#contact').getByRole('link', { name: ADDRESS });
    await link.scrollIntoViewIfNeeded();
    await link.click();

    await expect(page.getByRole('status').filter({ hasText: 'Email address copied' })).toHaveCount(
      1,
    );
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(ADDRESS);
    await expect(page).toHaveURL('/');
  });
});
