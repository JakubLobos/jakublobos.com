// The page's one animation loop (see lib/motion/frame-scheduler.ts for the API). It also sleeps
// while the tab is hidden.
import { createFrameScheduler, type FrameTick } from '../../lib/motion/frame-scheduler.ts';

const scheduler = createFrameScheduler({
  requestFrame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (handle) => {
    cancelAnimationFrame(handle);
  },
  now: () => performance.now(),
});

scheduler.setHidden(document.hidden);
document.addEventListener('visibilitychange', () => {
  scheduler.setHidden(document.hidden);
});

export const subscribe = (tick: FrameTick): (() => void) => scheduler.subscribe(tick);
export const wake = (): void => {
  scheduler.wake();
};
export type { FrameTick };
