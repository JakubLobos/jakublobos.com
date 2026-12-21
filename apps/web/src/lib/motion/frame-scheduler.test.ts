import { describe, expect, it, vi } from 'vitest';
import { createFrameScheduler, type FrameTick } from './frame-scheduler.ts';

function harness(maxDt?: number) {
  let clock = 0;
  let next = 1;
  const pending = new Map<number, (time: number) => void>();
  const scheduler = createFrameScheduler({
    requestFrame: (cb) => {
      const id = next++;
      pending.set(id, cb);
      return id;
    },
    cancelFrame: (id) => pending.delete(id),
    now: () => clock,
    ...(maxDt === undefined ? {} : { maxDt }),
  });
  /** Runs the pending frame `ms` after the previous one. */
  const step = (ms = 16): void => {
    clock += ms;
    const callbacks = [...pending.values()];
    pending.clear();
    for (const cb of callbacks) cb(clock);
  };
  return { scheduler, step, pending };
}

describe('createFrameScheduler', () => {
  it('runs one frame for all subscribers and passes dt in seconds', () => {
    const { scheduler, step, pending } = harness();
    const a = vi.fn<FrameTick>(() => true);
    const b = vi.fn<FrameTick>(() => true);
    scheduler.subscribe(a);
    scheduler.subscribe(b);
    expect(pending.size).toBe(1);
    step(20);
    expect(a).toHaveBeenCalledWith(20, 0.02);
    expect(b).toHaveBeenCalledTimes(1);
    expect(pending.size).toBe(1);
  });

  it('clamps dt', () => {
    const { scheduler, step } = harness(0.05);
    const tick = vi.fn<FrameTick>(() => true);
    scheduler.subscribe(tick);
    step(500);
    expect(tick).toHaveBeenLastCalledWith(500, 0.05);
  });

  it('stops requesting frames once every subscriber sleeps', () => {
    const { scheduler, step, pending } = harness();
    let frames = 2;
    scheduler.subscribe(() => --frames > 0);
    step();
    expect(pending.size).toBe(1);
    step();
    expect(pending.size).toBe(0);
    expect(scheduler.running).toBe(false);
  });

  it('wake() restarts sleeping subscribers with a fresh dt', () => {
    const { scheduler, step, pending } = harness();
    const tick = vi.fn<FrameTick>(() => false);
    scheduler.subscribe(tick);
    step(16);
    expect(pending.size).toBe(0);
    step(1000); // idle time: no frame runs
    scheduler.wake();
    step(16);
    expect(tick).toHaveBeenLastCalledWith(1032, 0.016);
  });

  it('unsubscribing the last subscriber cancels the pending frame', () => {
    const { scheduler, pending } = harness();
    const off = scheduler.subscribe(() => true);
    expect(pending.size).toBe(1);
    off();
    expect(pending.size).toBe(0);
  });

  it('a tick may unsubscribe itself', () => {
    const { scheduler, step, pending } = harness();
    const off = scheduler.subscribe(() => {
      off();
      return true;
    });
    step();
    expect(pending.size).toBe(0);
  });

  it('requests nothing while hidden and wakes everyone when shown', () => {
    const { scheduler, step, pending } = harness();
    const tick = vi.fn<FrameTick>(() => false);
    scheduler.subscribe(tick);
    scheduler.setHidden(true);
    expect(pending.size).toBe(0);
    scheduler.wake();
    expect(pending.size).toBe(0);
    scheduler.setHidden(false);
    expect(pending.size).toBe(1);
    step();
    expect(tick).toHaveBeenCalledTimes(1);
  });

  it('a throwing tick sleeps without stopping the others', () => {
    const { scheduler, step, pending } = harness();
    const ok = vi.fn<FrameTick>(() => true);
    scheduler.subscribe(() => {
      throw new Error('boom');
    });
    scheduler.subscribe(ok);
    expect(() => {
      step();
    }).toThrow('boom');
    expect(ok).toHaveBeenCalledTimes(1);
    expect(pending.size).toBe(1);
  });
});
