/**
 * One shared animation loop for every animation on a page.
 *
 * - `subscribe(tick)` adds an awake subscriber and returns its unsubscribe function.
 * - `tick(time, dt)` gets the frame time in ms and the seconds since the previous frame, clamped
 *   to [0, maxDt]; it returns `true` to get the next frame too, `false` to sleep.
 * - `wake()` puts every subscriber back to awake (e.g. on scroll, resize or a theme change).
 * - The loop requests no frame while nobody is awake or while the page is hidden.
 */
export type FrameTick = (time: number, dt: number) => boolean;

export interface FrameScheduler {
  subscribe(tick: FrameTick): () => void;
  wake(): void;
  setHidden(hidden: boolean): void;
  readonly running: boolean;
}

export interface FrameSchedulerDeps {
  requestFrame: (callback: (time: number) => void) => number;
  cancelFrame: (handle: number) => void;
  now: () => number;
  /** Seconds; one long frame (a GC pause, a slow device) must not throw the physics. */
  maxDt?: number;
}

const DEFAULT_MAX_DT = 0.1;

export function createFrameScheduler(deps: FrameSchedulerDeps): FrameScheduler {
  const maxDt = deps.maxDt ?? DEFAULT_MAX_DT;
  const awake = new Map<FrameTick, boolean>();
  let handle: number | null = null;
  let last = 0;
  let hidden = false;
  let inFrame = false;

  const anyAwake = (): boolean => {
    for (const on of awake.values()) if (on) return true;
    return false;
  };

  const frame = (time: number): void => {
    handle = null;
    const dt = Math.min(maxDt, Math.max(0, (time - last) / 1000));
    last = time;
    let failure: Error | null = null;
    inFrame = true;
    // A copy: a tick may subscribe or unsubscribe others.
    for (const [tick, on] of [...awake]) {
      if (!on || !awake.has(tick)) continue;
      let again = false;
      try {
        again = tick(time, dt);
      } catch (error) {
        failure ??=
          error instanceof Error ? error : new Error('frame tick failed', { cause: error });
      }
      // The tick may have unsubscribed itself.
      if (awake.has(tick)) awake.set(tick, again);
    }
    inFrame = false;
    request();
    if (failure !== null) throw failure;
  };

  const request = (): void => {
    if (handle !== null || hidden || !anyAwake()) return;
    handle = deps.requestFrame(frame);
  };

  const start = (): void => {
    // Restarting after a pause: the first dt measures from now, not from the last frame.
    if (handle === null && !inFrame) last = deps.now();
    request();
  };

  return {
    subscribe(tick) {
      awake.set(tick, true);
      start();
      return () => {
        awake.delete(tick);
        if (handle !== null && !anyAwake()) {
          deps.cancelFrame(handle);
          handle = null;
        }
      };
    },
    wake() {
      for (const tick of awake.keys()) awake.set(tick, true);
      start();
    },
    setHidden(value) {
      hidden = value;
      if (hidden && handle !== null) {
        deps.cancelFrame(handle);
        handle = null;
      } else if (!hidden) {
        for (const tick of awake.keys()) awake.set(tick, true);
        start();
      }
    },
    get running() {
      return handle !== null;
    },
  };
}
