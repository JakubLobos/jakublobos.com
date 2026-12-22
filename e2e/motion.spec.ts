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
  interface Probe {
    light: [string, string];
    /** Where the last pointermove was, from the field's corner, measured now. */
    pointer: [number, number];
  }

  // Read in one go in the page: the section can still shift while the guestbook loads.
  const probe = (field: Element): Probe => {
    const style = (field as HTMLElement).style;
    const box = field.getBoundingClientRect();
    const last = (window as unknown as { lastPointer: [number, number] }).lastPointer;
    return {
      light: [style.getPropertyValue('--mx'), style.getPropertyValue('--my')],
      pointer: [last[0] - box.left, last[1] - box.top],
    };
  };

  for (const reduced of [false, true]) {
    test(`follows the pointer over a field${reduced ? ', unless motion is reduced' : ''}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
      await gotoLocale(page, 'en');
      await page.evaluate(() => {
        document.addEventListener('pointermove', (e) => {
          (window as unknown as { lastPointer: [number, number] }).lastPointer = [
            e.clientX,
            e.clientY,
          ];
        });
      });
      const field = page
        .locator('[data-field-glow]')
        .filter({ has: page.locator('#guestbook-body') });
      await field.scrollIntoViewIfNeeded();
      // The latest note loads above the field and can move it; a light written before a shift
      // stays put until the pointer moves again, so wait for the layout to settle.
      await expect
        .poll(async () => {
          const before = await field.boundingBox();
          await page.waitForTimeout(250);
          return JSON.stringify(before) === JSON.stringify(await field.boundingBox());
        })
        .toBe(true);

      const probes: Probe[] = [];
      for (const from of ['left', 'right'] as const) {
        const box = await field.boundingBox();
        if (!box) throw new Error('the guestbook field has no box');
        await page.mouse.move(from === 'left' ? box.x + 40 : box.x + box.width - 60, box.y + 20);
        // Two frames: the move is written on the shared frame loop.
        await page.evaluate(
          () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
        );
        probes.push(await field.evaluate(probe));
      }

      for (const { light, pointer } of probes) {
        if (reduced) {
          expect(light).toEqual(['', '']);
        } else {
          // Engines round the pointer to whole pixels differently, so allow a pixel either way.
          expect(Math.abs(Number.parseFloat(light[0]) - pointer[0])).toBeLessThanOrEqual(1);
          expect(Math.abs(Number.parseFloat(light[1]) - pointer[1])).toBeLessThanOrEqual(1);
        }
      }
      if (!reduced) {
        const [left, right] = probes.map((p) => p.pointer[0]);
        expect((right ?? 0) - (left ?? 0)).toBeGreaterThan(100);
      }
    });
  }
});
