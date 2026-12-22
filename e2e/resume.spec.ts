import { expect, fulfillJson, test } from './fixtures.ts';
import { API } from './ports.ts';

test.use({ reducedMotion: 'reduce', locale: 'en-US' });

const RESUME = `${API}/api/resume`;

// Fake verifier and a generated fixture PDF (playwright.config.ts).
test.describe('@resume download', () => {
  test.use({ ignoredConsoleErrors: [/Failed to load resource|status of (429|503)/i] });

  test('downloads the PDF under its fixed name and says so', async ({ page }) => {
    await page.goto('/');
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Get my resume' }).click();

    const download = await downloading;
    expect(download.suggestedFilename()).toBe('Jakub_Lobos_CV.pdf');
    await expect(page.getByText('Resume downloaded.')).toBeVisible();
  });

  test('holds the busy face and shows the loader until the download answers', async ({ page }) => {
    let release = (): void => undefined;
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(RESUME, async (route) => {
      await held;
      await route.fallback();
    });
    await page.goto('/');
    const button = page.getByRole('button', { name: 'Get my resume' });
    const width = (await button.boundingBox())?.width;
    const downloading = page.waitForEvent('download');
    await button.click();

    await expect(button).toHaveAttribute('aria-busy', 'true');
    await expect(button).toHaveAttribute('aria-disabled', 'true');
    expect((await button.boundingBox())?.width).toBe(width);
    const loader = page.locator('resume-download .pending');
    await expect(loader).toBeVisible();
    await expect(page.locator('resume-download [data-status]')).toHaveText(
      'Checking that you are human…',
    );

    release();
    await downloading;
    await expect(button).not.toHaveAttribute('aria-busy');
    await expect(button).not.toHaveAttribute('aria-disabled');
    await expect(loader).toBeHidden();
  });

  const failures = [
    {
      name: 'rate limited',
      status: 429,
      code: 'RATE_LIMITED',
      text: 'Too many attempts. Please try again in a few minutes.',
    },
    {
      name: 'unavailable',
      status: 503,
      code: 'RESUME_UNAVAILABLE',
      text: 'The resume is unavailable right now. Please email me instead.',
    },
  ] as const;

  for (const { name, status, code, text } of failures) {
    test(`${name}: explains the failure and downloads nothing`, async ({ page }) => {
      await page.route(RESUME, (route) =>
        fulfillJson(route, status, { error: { code, message: name } }),
      );
      const downloads: string[] = [];
      page.on('download', (download) => downloads.push(download.suggestedFilename()));
      await page.goto('/');
      await page.getByRole('button', { name: 'Get my resume' }).click();

      await expect(page.getByText(text)).toBeVisible();
      await expect(page.getByRole('button', { name: 'Get my resume' })).not.toHaveAttribute(
        'aria-busy',
      );
      expect(downloads).toEqual([]);
    });
  }
});
