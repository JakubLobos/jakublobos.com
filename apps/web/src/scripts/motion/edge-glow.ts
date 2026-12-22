// Drives the two edge glows (components/site/EdgeGlow.astro) from scroll speed on the shared
// frame loop. The loop only reads scrollY and writes transform and opacity; it sleeps at rest.
import { edgeLook, pushGlow, restingGlow, stepGlow } from '../../lib/motion/edge-glow.ts';
import { subscribe } from './frame-loop.ts';

const top = document.querySelector<HTMLElement>('[data-edge-glow="top"]');
const bottom = document.querySelector<HTMLElement>('[data-edge-glow="bottom"]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

if (top && bottom) {
  let state = restingGlow();
  let lastY = window.scrollY;
  let off: (() => void) | null = null;

  const paint = (element: HTMLElement, edge: 'top' | 'bottom') => {
    const look = edgeLook(state.level, edge);
    element.style.setProperty('--glow-opacity', look.opacity.toFixed(3));
    element.style.setProperty('--glow-scale', look.scaleY.toFixed(3));
  };

  // lastY holds the resting position while asleep, so the first frame sees the whole scroll.
  // That frame's dt only measures from the wake-up (it can be 0), so it counts as one 60 fps frame.
  let fresh = true;

  const tick = (_time: number, dt: number): boolean => {
    const y = window.scrollY;
    const span = fresh ? 1 / 60 : Math.max(dt, 1 / 120);
    fresh = false;
    // A jump of over a viewport in one frame (anchor, Home/End, scrollIntoView) isn't a fast scroll.
    const moved = Math.abs(y - lastY) > window.innerHeight ? 0 : y - lastY;
    const frame = stepGlow(state, moved / span, span);
    lastY = y;
    state = frame.state;
    paint(top, 'top');
    paint(bottom, 'bottom');
    if (!frame.active) {
      off?.();
      off = null;
    }
    return frame.active;
  };

  const start = () => {
    if (reduced.matches || off) return;
    fresh = true;
    off = subscribe(tick);
  };

  // At the very top or bottom nothing scrolls, so wheel and swipe intent feed the glow instead.
  const push = (delta: number) => {
    if (reduced.matches) return;
    const atTop = window.scrollY <= 0;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
    if (!((atTop && delta < 0) || (atEnd && delta > 0))) return;
    state = pushGlow(state, Math.max(-160, Math.min(160, delta)));
    start();
  };

  let touchY: number | null = null;
  window.addEventListener('scroll', start, { passive: true });
  window.addEventListener(
    'wheel',
    (event) => {
      // deltaMode 1 counts lines; about 32 px each.
      push(event.deltaMode === 1 ? event.deltaY * 32 : event.deltaY);
    },
    { passive: true },
  );
  window.addEventListener(
    'touchstart',
    (event) => {
      touchY = event.touches[0]?.clientY ?? null;
    },
    { passive: true },
  );
  window.addEventListener(
    'touchmove',
    (event) => {
      const y = event.touches[0]?.clientY;
      if (y === undefined || touchY === null) return;
      push((touchY - y) * 2.2);
      touchY = y;
    },
    { passive: true },
  );
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    off?.();
    off = null;
    state = restingGlow();
    lastY = window.scrollY;
    paint(top, 'top');
    paint(bottom, 'bottom');
  });
}
