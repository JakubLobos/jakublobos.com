import type { Browser } from '@playwright/test';
import { expect, gotoLocale, test } from './fixtures.ts';

const probe = () => {
  const glow = document.querySelector('[data-edge-glow="bottom"]');
  const mirror = document.querySelector('typing-field .mirror');
  return {
    glow: glow ? getComputedStyle(glow).display : 'missing',
    glowLit: glow ? Number(getComputedStyle(glow).opacity) > 0.05 : false,
    mirror: mirror ? getComputedStyle(mirror).display : 'missing',
    scroll: getComputedStyle(document.documentElement).scrollBehavior,
  };
};

async function sample(browser: Browser, baseURL: string | undefined, reduced: boolean) {
  const context = await browser.newContext({
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    ...(baseURL === undefined ? {} : { baseURL }),
  });
  try {
    const page = await context.newPage();
    await gotoLocale(page, 'en');
    // The mirror is gated on the custom element being defined; wait for the script first.
    await page.waitForFunction(() => customElements.get('typing-field') !== undefined);
    // Fast wheel scrolling down must light the bottom edge glow, unless motion is reduced.
    await page.mouse.move(700, 400);
    for (let step = 0; step < 6; step += 1) {
      await page.mouse.wheel(0, 600);
      await page.waitForTimeout(16);
    }
    return await page.evaluate(probe);
  } finally {
    await context.close();
  }
}

test.describe('@motion', () => {
  test('reduced motion: no edge glow, no type-in mirror, instant scrolling', async ({
    browser,
    baseURL,
  }) => {
    expect(await sample(browser, baseURL, true)).toEqual({
      glow: 'none',
      glowLit: false,
      mirror: 'none',
      scroll: 'auto',
    });
  });

  test('no preference: the same probes report motion (guards the test above)', async ({
    browser,
    baseURL,
  }) => {
    const result = await sample(browser, baseURL, false);
    expect(result.glow).toBe('block');
    expect(result.glowLit).toBe(true);
    expect(result.mirror).toBe('block');
    expect(result.scroll).toBe('smooth');
  });
});
