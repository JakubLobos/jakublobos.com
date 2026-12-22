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

test.describe('@motion field light', () => {
  // The light's centre, in px from the field's corner; empty while it sits at the CSS default.
  const lightAt = (field: Element) => {
    const style = (field as HTMLElement).style;
    return [style.getPropertyValue('--mx'), style.getPropertyValue('--my')];
  };

  for (const reduced of [false, true]) {
    test(`follows the pointer over a field${reduced ? ', unless motion is reduced' : ''}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
      await gotoLocale(page, 'en');
      const field = page
        .locator('[data-field-glow]')
        .filter({ has: page.locator('#guestbook-body') });
      await field.scrollIntoViewIfNeeded();
      const box = await field.boundingBox();
      if (!box) throw new Error('the guestbook field has no box');

      const marks: string[][] = [];
      for (const dx of [40, box.width - 60]) {
        await page.mouse.move(box.x + dx, box.y + 20);
        // Two frames: the move is written on the shared frame loop.
        await page.evaluate(
          () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
        );
        marks.push(await field.evaluate(lightAt));
      }

      if (reduced) {
        expect(marks.flat()).toEqual(['', '', '', '']);
      } else {
        // Engines round the pointer to whole pixels differently, so allow a pixel either way.
        const [first, second] = marks.map((mark) => mark.map((value) => Number.parseFloat(value)));
        const near = (value: number | undefined, target: number) =>
          value !== undefined && Math.abs(value - target) <= 1;
        expect(near(first?.[0], 40) && near(first?.[1], 20)).toBe(true);
        expect(near(second?.[0], box.width - 60) && near(second?.[1], 20)).toBe(true);
      }
    });
  }
});
