import { test as plain, type Page } from '@playwright/test';
import { expect, gotoLocale, test } from './fixtures.ts';

// Behaviour only: the effective theme is read from <html data-theme>, the toggle by its role,
// name and pressed state. Looks are covered by the contrast spec and the showcase.
const html = (page: Page) => page.locator('html');
const toggle = (page: Page, name = 'Dark theme') => page.getByRole('button', { name });

test.use({ locale: 'en-US' });

test.describe('@theme', () => {
  test.describe('with a dark system setting', () => {
    test.use({ colorScheme: 'dark' });

    test('nothing stored gives dark, and the toggle says so', async ({ page }) => {
      await gotoLocale(page, 'en');
      await expect(html(page)).toHaveAttribute('data-theme', 'dark');
      await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
    });
  });

  test('without a stored choice the theme follows the system live', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await gotoLocale(page, 'en');
    await expect(html(page)).toHaveAttribute('data-theme', 'light');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html(page)).toHaveAttribute('data-theme', 'dark');
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
  });

  test('the toggle flips the theme and the choice survives a reload and /pl', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await gotoLocale(page, 'en');
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');

    await toggle(page).click();
    await expect(html(page)).toHaveAttribute('data-theme', 'dark');
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');

    await page.reload();
    await expect(html(page)).toHaveAttribute('data-theme', 'dark');
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');

    await gotoLocale(page, 'pl');
    await expect(html(page)).toHaveAttribute('data-theme', 'dark');
    await expect(toggle(page, 'Ciemny motyw')).toHaveAttribute('aria-pressed', 'true');

    // A stored choice outranks the system setting.
    await toggle(page, 'Ciemny motyw').click();
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.reload();
    await expect(html(page)).toHaveAttribute('data-theme', 'light');
    await expect(toggle(page, 'Ciemny motyw')).toHaveAttribute('aria-pressed', 'false');
  });

  test('a stored choice is applied before the body is parsed', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await gotoLocale(page, 'en');
    await page.evaluate(() => {
      localStorage.setItem('jl-theme', 'dark');
    });
    // Records data-theme as <body> is inserted, i.e. before any content can paint.
    // Init scripts run before <html> exists, so watch the whole document.
    await page.addInitScript(() => {
      new MutationObserver((records, observer) => {
        if (records.some((r) => [...r.addedNodes].some((n) => n.nodeName === 'BODY'))) {
          const root = document.documentElement;
          root.setAttribute('data-theme-at-body', root.dataset.theme ?? 'none');
          observer.disconnect();
        }
      }).observe(document, { childList: true, subtree: true });
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(html(page)).toHaveAttribute('data-theme-at-body', 'dark');
    await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  });

  test('garbage in storage is ignored', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await gotoLocale(page, 'en');
    await page.evaluate(() => {
      localStorage.setItem('jl-theme', 'purple');
    });
    await page.reload();
    await expect(html(page)).toHaveAttribute('data-theme', 'dark');
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
  });
});

plain.describe('@theme without JavaScript', () => {
  plain.use({ javaScriptEnabled: false, locale: 'en-US', colorScheme: 'dark' });

  plain('the toggle is hidden and the page follows the system', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByRole('button', { name: 'Dark theme', includeHidden: true }),
    ).toBeHidden();
    await expect(html(page)).not.toHaveAttribute('data-theme', /./);
    // The dark side of --surface-page.
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(13, 20, 48)');
  });
});
