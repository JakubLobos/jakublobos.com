import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures.ts';

test.use({ reducedMotion: 'reduce', locale: 'en-US' });

const SECTIONS = [
  { id: 'experience', name: 'Experience' },
  { id: 'skills', name: 'Skills' },
  { id: 'guestbook', name: 'Guestbook' },
  { id: 'contact', name: 'Contact' },
] as const;

test.describe('@nav desktop', () => {
  test('anchors scroll to their section and mark it with aria-current', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'the desktop nav is replaced by the menu on narrow screens');
    await page.goto('/');
    const nav = page.locator('scroll-spy');

    for (const { id, name } of SECTIONS) {
      const link = nav.getByRole('link', { name, exact: true });
      await link.click();
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      await expect(link).toHaveAttribute('aria-current', 'location');
      await expect(nav.locator('[aria-current="location"]')).toHaveCount(1);
      await expect(page.locator(`#${id}`), `#${id} is scrolled into view`).toBeInViewport();
    }
  });

  test('the pill holds the links, the language switcher and the theme toggle', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'the pill shows the menu button on narrow screens');
    await page.goto('/');
    const header = page.locator('header');
    await expect(header.getByRole('link', { name: 'Projects' })).toHaveCount(0);
    await expect(header.getByRole('group', { name: 'Language' })).toBeVisible();
    await expect(header.getByRole('button', { name: /theme/i })).toBeVisible();
    await expect(header.getByRole('button', { name: 'Open menu' })).toBeHidden();
    // No home link on the home page; the subpages get one.
    await expect(header.getByRole('link', { name: 'Home', exact: true })).toHaveCount(0);

    await page.goto('/privacy');
    await header.getByRole('link', { name: 'Home', exact: true }).click();
    await expect(page).toHaveURL('/');
  });

  test('subpage nav links lead to the home sections', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the desktop nav is replaced by the menu on narrow screens');
    await page.goto('/privacy');
    await page.locator('scroll-spy').getByRole('link', { name: 'Guestbook', exact: true }).click();
    await expect(page).toHaveURL(/\/#guestbook$/);
    await expect(page.locator('#guestbook')).toBeInViewport();
  });
});

test.describe('@nav mobile menu', () => {
  const dialog = (page: Page) => page.locator('#mobile-menu');
  const trigger = (page: Page) => page.getByRole('button', { name: 'Open menu' });

  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(!isMobile, 'the menu only exists on narrow screens');
    await page.goto('/');
  });

  test('opens, traps focus, locks scroll, and closes on Escape with focus restored', async ({
    page,
  }) => {
    await trigger(page).click();
    await expect(dialog(page)).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-menu-open', '');
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('button', { name: 'Close menu' })).toBeFocused();
    expect(await page.locator('html').evaluate((el) => getComputedStyle(el).overflow)).toBe(
      'hidden',
    );
    await expectNoA11yViolations(page, { include: '#mobile-menu' });

    // Tabbing forwards and backwards past either end never leaves the dialog.
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < 14; i += 1) {
        await page.keyboard.press(key);
        expect(await page.evaluate(() => document.activeElement?.closest('dialog')?.id)).toBe(
          'mobile-menu',
        );
      }
    }

    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await expect(page.locator('html')).not.toHaveAttribute('data-menu-open', '');
    await expect(trigger(page)).toBeFocused();
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('the open menu is accessible in the dark theme', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await trigger(page).click();
    await expect(dialog(page)).toBeVisible();
    await expectNoA11yViolations(page, { include: '#mobile-menu' });
  });

  test('a link click closes the menu and goes to the section', async ({ page }) => {
    await trigger(page).click();
    await dialog(page)
      .getByRole('link', { name: /Skills/ })
      .click();
    await expect(dialog(page)).toBeHidden();
    await expect(page).toHaveURL(/#skills$/);
    await expect(page.locator('html')).not.toHaveAttribute('data-menu-open', '');
  });

  test('the theme toggle sits beside the menu button; the language switcher is in the menu', async ({
    page,
  }) => {
    await expect(page.locator('header').getByRole('button', { name: /theme/i })).toBeVisible();
    await expect(page.locator('header').getByRole('group', { name: 'Language' })).toBeHidden();
    await trigger(page).click();
    await dialog(page).getByRole('link', { name: /PL/ }).click();
    await expect(page).toHaveURL('/pl');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  });

  test('the cookie banner hides while the menu is open', async ({ page }) => {
    const banner = page.getByRole('region', { name: 'Cookie consent' });
    await page.getByRole('button', { name: 'Cookie settings' }).click();
    await expect(banner).toBeVisible();
    await trigger(page).click();
    await expect(banner).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(banner).toBeVisible();
  });
});
