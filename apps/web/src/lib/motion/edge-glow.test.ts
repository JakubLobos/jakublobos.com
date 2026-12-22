import { describe, expect, it } from 'vitest';
import { edgeLook, pushGlow, restingGlow, stepGlow } from './edge-glow.ts';

const FRAME = 1 / 60;

describe('stepGlow', () => {
  it('stays asleep when nothing moves', () => {
    expect(stepGlow(restingGlow(), 0, FRAME)).toEqual({ state: restingGlow(), active: false });
  });

  it('rises with downward speed and caps at full strength', () => {
    let state = restingGlow();
    for (let i = 0; i < 60; i += 1) state = stepGlow(state, 10_000, FRAME).state;
    expect(state.level).toBeGreaterThan(0.99);
    expect(state.level).toBeLessThanOrEqual(1);
  });

  it('goes negative when scrolling up', () => {
    expect(stepGlow(restingGlow(), -2100, FRAME).state.level).toBeLessThan(0);
  });

  it('fades back to rest and then sleeps', () => {
    let frame = stepGlow({ level: 1, push: 0 }, 0, FRAME);
    let frames = 1;
    while (frame.active && frames < 1000) {
      frame = stepGlow(frame.state, 0, FRAME);
      frames += 1;
    }
    expect(frame.active).toBe(false);
    expect(frame.state.level).toBe(0);
    // Slow fade: well over a second at 60 fps.
    expect(frames).toBeGreaterThan(60);
  });

  it('is frame-rate independent', () => {
    let fast = restingGlow();
    for (let i = 0; i < 4; i += 1) fast = stepGlow(fast, 3000, FRAME).state;
    const slow = stepGlow(stepGlow(restingGlow(), 3000, 2 * FRAME).state, 3000, 2 * FRAME).state;
    expect(slow.level).toBeCloseTo(fast.level, 6);
  });
});

describe('pushGlow', () => {
  it('lights the edge without any scroll, then decays', () => {
    const pushed = pushGlow(restingGlow(), -450);
    expect(pushed.push).toBeCloseTo(-0.5);
    const frame = stepGlow(pushed, 0, FRAME);
    expect(frame.active).toBe(true);
    expect(frame.state.level).toBeLessThan(0);
  });

  it('is capped', () => {
    expect(pushGlow(restingGlow(), 100_000).push).toBe(0.9);
  });
});

describe('edgeLook', () => {
  it('shows only the edge the page moves towards', () => {
    expect(edgeLook(0.8, 'bottom')).toEqual({ opacity: 0.4, scaleY: 0.55 + 0.32 });
    expect(edgeLook(0.8, 'top')).toEqual({ opacity: 0, scaleY: 0.55 });
    expect(edgeLook(-1, 'top').opacity).toBe(0.5);
  });
});
