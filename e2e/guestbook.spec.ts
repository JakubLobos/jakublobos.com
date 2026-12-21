import type { Page } from '@playwright/test';
import {
  expect,
  expectNoA11yViolations,
  fulfillJson,
  latestGuestbookBody,
  sendsForReal,
  test,
  uniqueWord,
} from './fixtures.ts';
import { API } from './ports.ts';

// The type-in mirror animates per character; the visible control text is what we assert on.
test.use({ reducedMotion: 'reduce', locale: 'en-US' });

const LATEST = `${API}/api/guestbook/latest`;
const SUBMIT = `${API}/api/guestbook`;
const STATUS = `${API}/api/guestbook/submissions/*`;
const RELEASED = { data: { message: null } };

async function openGuestbook(page: Page): Promise<void> {
  await page.goto('/');
  await page.locator('#guestbook').scrollIntoViewIfNeeded();
  // The controls ship disabled and the script enables them.
  await expect(page.getByRole('button', { name: 'Leave a mark' })).toBeEnabled();
}

async function leaveMark(page: Page, text: string, paint?: string): Promise<void> {
  await page.locator('#guestbook-body').fill(text);
  if (paint !== undefined) await page.getByRole('radio', { name: paint }).check({ force: true });
  await page.getByRole('button', { name: 'Leave a mark' }).click();
}

test.describe('@guestbook display states', () => {
  // Mocked 500s and aborts are logged by the browser as failed resource loads.
  test.use({ ignoredConsoleErrors: [/Failed to load resource|net::ERR|status of 500/i] });

  const visitor = (page: Page) => page.locator('last-visitor');

  test('loading is visible before the fetch resolves, then the message replaces it', async ({
    page,
  }) => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(LATEST, async (route) => {
      await gate;
      await fulfillJson(route, 200, {
        data: {
          message: {
            id: 'e2e',
            body: 'Delayed hello',
            paint: 'coral',
            publishedAt: '2026-01-01T00:00:00.000Z',
          },
        },
      });
    });
    await page.goto('/');
    await page.locator('#guestbook').scrollIntoViewIfNeeded();

    await expect(visitor(page)).toHaveAttribute('data-state', 'loading');
    await expect(page.locator('[data-stage]')).toHaveAttribute('aria-busy', 'true');
    await expect(page.getByText('Loading the latest mark…')).toBeAttached();

    release();
    await expect(visitor(page)).toHaveAttribute('data-state', 'message');
    await expect(page.locator('[data-quote-text]')).toHaveText('Delayed hello');
    await expect(page.locator('[data-quote-text]')).toHaveAttribute('data-paint', 'coral');
  });

  test('a null message shows the empty state', async ({ page }) => {
    await page.route(LATEST, (route) => fulfillJson(route, 200, RELEASED));
    await page.goto('/');
    await page.locator('#guestbook').scrollIntoViewIfNeeded();
    await expect(visitor(page)).toHaveAttribute('data-state', 'empty');
    await expect(page.getByText('No marks yet. Be the first to leave one!')).toBeVisible();
  });

  for (const failure of ['500', 'abort'] as const) {
    test(`an API ${failure} shows the error line and "Try again" recovers`, async ({ page }) => {
      let calls = 0;
      await page.route(LATEST, async (route) => {
        calls += 1;
        if (calls > 1) {
          await fulfillJson(route, 200, RELEASED);
        } else if (failure === '500') {
          await fulfillJson(route, 500, { error: { code: 'INTERNAL', message: 'boom' } });
        } else {
          await route.abort('failed');
        }
      });
      await page.goto('/');
      await page.locator('#guestbook').scrollIntoViewIfNeeded();

      await expect(visitor(page)).toHaveAttribute('data-state', 'error');
      await expect(page.getByText('Couldn’t load the latest mark right now.')).toBeVisible();

      await page.getByRole('button', { name: 'Try again' }).click();
      await expect(visitor(page)).toHaveAttribute('data-state', 'empty');
      await expect(page.locator('[data-stage]')).toBeFocused();
    });
  }
});

test.describe('@guestbook form', () => {
  test('loads the last-visitor block and is accessible', async ({ page }) => {
    await openGuestbook(page);
    // The database is shared between projects, so the state depends on test order; both are valid.
    await expect(page.locator('last-visitor')).toHaveAttribute('data-state', /^(empty|message)$/);
    await expectNoA11yViolations(page, { include: '#guestbook' });
  });

  test('shows a localized field error without sending anything', async ({ page }) => {
    const posts: string[] = [];
    page.on('request', (request) => {
      if (request.method() === 'POST') posts.push(request.url());
    });
    await openGuestbook(page);

    const field = page.locator('#guestbook-body');
    await field.fill('visit example.com now');
    await page.getByRole('button', { name: 'Leave a mark' }).click();

    await expect(page.locator('#guestbook-error')).toHaveText(/Links aren’t allowed/);
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveValue('visit example.com now');
    expect(posts).toEqual([]);

    await field.fill('a plain message');
    await expect(page.locator('#guestbook-error')).toBeEmpty();
    await expectNoA11yViolations(page, { include: '#guestbook' });
  });

  test('submitting echoes the text with its paint in the checking modal, then resets', async ({
    page,
  }) => {
    // Real sends are covered by the moderation journey below; here both answers are stubbed so
    // every project can exercise the modal without spending the server's global cap.
    await page.route(SUBMIT, (route) => fulfillJson(route, 202, { data: { status: 'received' } }));
    await page.route(STATUS, (route) => fulfillJson(route, 200, { data: { status: 'pending' } }));
    await openGuestbook(page);

    await leaveMark(page, 'Hello from the modal check', 'Lavender');

    const modal = page.getByRole('dialog', { name: 'Checking your note…' });
    await expect(modal).toBeVisible();
    await expect(modal.locator('[data-echo-text]')).toHaveText('Hello from the modal check');
    await expect(modal.locator('[data-echo-text]')).toHaveAttribute('data-paint', 'violet');
    await expect(modal.locator('[data-status-live]')).toContainText('usually takes a few seconds');
    await expect(page.getByRole('button', { name: 'Got it' })).toBeFocused();
    await expect(page.locator('#guestbook-body')).toHaveValue('');
    await expectNoA11yViolations(page, { include: '#guestbook-modal' });

    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
    await expect(page.locator('#guestbook-body')).toBeFocused();
  });
});

test.describe('@guestbook status after a reload', () => {
  test('a reload mid-review keeps watching the note until its outcome', async ({ page }) => {
    const note = 'Hello across a reload';
    let review: 'pending' | 'approved' = 'pending';
    const polled: string[] = [];
    await page.route(SUBMIT, (route) => fulfillJson(route, 202, { data: { status: 'received' } }));
    await page.route(STATUS, (route) => {
      polled.push(new URL(route.request().url()).pathname.split('/').at(-1) ?? '');
      return fulfillJson(route, 200, { data: { status: review } });
    });
    await page.route(LATEST, (route) =>
      fulfillJson(
        route,
        200,
        review === 'approved'
          ? {
              data: {
                message: {
                  id: 'e2e',
                  body: note,
                  paint: 'violet',
                  publishedAt: '2026-01-01T00:00:00.000Z',
                },
              },
            }
          : RELEASED,
      ),
    );
    await openGuestbook(page);
    await leaveMark(page, note, 'Lavender');
    await expect.poll(() => polled.length, { timeout: 10_000 }).toBeGreaterThan(0);
    const token = polled[0];

    await page.reload();
    const before = polled.length;
    await expect.poll(() => polled.slice(before), { timeout: 10_000 }).toContain(token);
    review = 'approved';

    // Not scoped to the dialog, which stays closed after a reload today.
    await expect(page.getByText('Your note is live!', { exact: true })).toBeAttached({
      timeout: 15_000,
    });
    await page.locator('#guestbook').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-quote-text]')).toHaveText(note);
    await expect(page.locator('[data-quote-text]')).toHaveAttribute('data-paint', 'violet');
  });
});

test.describe('@guestbook unknown submission token', () => {
  // The browser logs the stubbed 404 as a failed resource load.
  test.use({ ignoredConsoleErrors: [/Failed to load resource|status of 404/i] });

  test('ends in the "taking longer" state and stops polling', async ({ page }) => {
    await page.route(SUBMIT, (route) => fulfillJson(route, 202, { data: { status: 'received' } }));
    let polls = 0;
    await page.route(STATUS, (route) => {
      polls += 1;
      return fulfillJson(route, 404, { error: { code: 'NOT_FOUND', message: 'Unknown' } });
    });
    await openGuestbook(page);
    await leaveMark(page, 'Hello from the slow check');

    const modal = page.locator('[data-guestbook-modal]');
    await expect(modal.locator('[data-status-title]')).toHaveText(
      'This is taking longer than usual.',
      { timeout: 10_000 },
    );
    await expect(modal).toContainText('If your note is approved, it will appear on the site.');
    await expectNoA11yViolations(page, { include: '#guestbook-modal' });
    expect(polls).toBe(1);
  });
});

test.describe('@guestbook moderation outcomes (real server)', () => {
  test('the modal reports each outcome; rejected and failed reviews never publish; XSS stays text', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(!sendsForReal(testInfo.project.name), 'one real run: the global caps are shared');
    // Five posts per run vs a cap of 20/hour: `--repeat-each` would hit 503s.
    test.skip(
      testInfo.repeatEachIndex > 0,
      'one real run per invocation: the global cap is shared',
    );
    test.setTimeout(90_000);
    const dialogs: string[] = [];
    page.on('dialog', (dialog) => {
      dialogs.push(dialog.message());
      void dialog.dismiss();
    });
    await openGuestbook(page);

    const word = uniqueWord();
    const modal = page.locator('[data-guestbook-modal]');
    const title = modal.locator('[data-status-title]');
    const hello = `Hello from the e2e suite ${word}`;
    const close = async () => {
      await page.getByRole('button', { name: 'Got it' }).click();
      await expect(modal).toBeHidden();
      await expect(page.locator('#guestbook-body')).toHaveValue('');
    };

    // A moderation reject and a suitability reject each end in a vague, localized reason.
    const rejections = [
      { text: `[flag] ${hello}`, reason: 'It doesn’t fit the tone of this site.' },
      { text: `[unsuitable] ${hello}`, reason: 'It looks like a meme or isn’t about the site.' },
    ];
    for (const { text, reason } of rejections) {
      await leaveMark(page, text);
      await expect(modal).toBeVisible();
      await expect(modal.locator('[data-echo-text]')).toHaveText(text);
      await expect(title).toHaveText('Oh no… your note didn’t pass review.', { timeout: 15_000 });
      await expect(modal.locator('[data-status-copy]')).toHaveText(reason);
      await expect(modal.locator('[data-status-live]')).toContainText(reason);
      await close();
    }

    // A review that keeps failing stays "checking" until another visitor's newer note wins.
    const failing = `[fail] ${hello}`;
    await leaveMark(page, failing);
    await expect(title).toHaveText('Checking your note…');
    const newer = `Another visitor was faster ${word}`;
    const answered = await page.evaluate(
      async ([url, body]) => {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            body,
            paint: 'blue',
            clientRequestId: crypto.randomUUID(),
            locale: 'en',
            website: '',
          }),
        });
        return response.status;
      },
      [SUBMIT, newer] as const,
    );
    expect(answered).toBe(202);
    await expect(title).toHaveText('Someone was a little faster', { timeout: 20_000 });
    await close();

    // An approval swaps the quote behind the modal without a reload.
    const payload = `<img src=x onerror=window.__xss=1> ${hello}`;
    await leaveMark(page, payload, 'Lavender');
    await expect(modal.locator('[data-echo-text]')).toHaveText(payload);
    await expect(title).toHaveText('Your note is live!', { timeout: 15_000 });
    const quote = page.locator('[data-quote-text]');
    await expect(quote).toHaveText(payload);
    await expect(quote.locator('img')).toHaveCount(0);
    await expect(quote).toHaveAttribute('data-paint', 'violet');
    await close();

    const seen = new Set<string>();
    await expect
      .poll(
        async () => {
          const body = await latestGuestbookBody(request);
          if (body !== null) seen.add(body);
          return body;
        },
        { timeout: 5_000, intervals: [250] },
      )
      .toBe(payload);
    for (const text of [`[flag] ${hello}`, `[unsuitable] ${hello}`, failing]) {
      expect(seen).not.toContain(text);
    }

    await page.reload();
    await page.locator('#guestbook').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-quote-text]')).toHaveText(payload);
    expect(await page.evaluate(() => '__xss' in window)).toBe(false);
    expect(dialogs).toEqual([]);
    await expectNoA11yViolations(page, { include: '#guestbook' });
  });
});
