import { describe, expect, it } from 'vitest';
import {
  createDropState,
  dropLook,
  holdPress,
  isSettled,
  outlinePath,
  pillOutline,
  pointerEnter,
  pressEnd,
  pressStart,
  releasePress,
  resetDrop,
  stepDrop,
  type DropState,
} from './drop-physics.ts';

const outline = pillOutline(180, 48);

function run(s: DropState, seconds: number, dt = 1 / 60): void {
  for (let t = 0; t < seconds; t += dt) stepDrop(s, outline, dt);
}

/** Hover, press for 0.3 s and release, all at one point. */
function pressAndRelease(dt = 1 / 60): DropState {
  const s = createDropState();
  pointerEnter(s, 30, -6);
  pressStart(s, 30, -6);
  run(s, 0.3, dt);
  pressEnd(s);
  return s;
}

describe('pillOutline', () => {
  it('puts every point on the pill with a unit normal', () => {
    for (let i = 0; i < outline.bx.length; i++) {
      expect(Math.hypot(outline.nx[i]!, outline.ny[i]!)).toBeCloseTo(1, 5);
      expect(Math.abs(outline.by[i]!)).toBeLessThanOrEqual(24.0001);
      expect(Math.abs(outline.bx[i]!)).toBeLessThanOrEqual(90.0001);
    }
  });
});

describe('stepDrop', () => {
  it('dents the outline under the press and lowers the button', () => {
    const s = createDropState();
    pressStart(s, 30, -24);
    run(s, 0.2);
    const look = dropLook(s, outline, true);
    expect(Math.min(...s.u)).toBeLessThan(-1);
    expect(look.lift).toBeGreaterThan(2);
    expect(isSettled(s)).toBe(false);
  });

  it('overshoots into a bulge on release, then settles flat', () => {
    const s = pressAndRelease();
    let lowest = Infinity;
    for (let t = 0; t < 0.4; t += 1 / 60) {
      stepDrop(s, outline, 1 / 60);
      lowest = Math.min(lowest, s.press.x);
    }
    expect(lowest).toBeLessThan(-0.05);
    run(s, 2);
    expect(isSettled(s)).toBe(true);
    expect(Math.max(...s.u.map(Math.abs))).toBeLessThan(0.03);
  });

  it('keeps a quick tap visible for its minimum press time', () => {
    const s = createDropState();
    pressStart(s, 0, 0);
    pressEnd(s);
    run(s, 0.12);
    expect(s.press.x).toBeGreaterThan(0.5);
  });

  it('stays finite and settles with long frames', () => {
    const s = pressAndRelease(0.1);
    run(s, 3, 0.5);
    for (const value of [...s.u, ...s.v, s.press.x, s.hover.x, s.focusX.x]) {
      expect(Number.isFinite(value)).toBe(true);
    }
    expect(Math.max(...s.u.map(Math.abs))).toBeLessThan(2);
    run(s, 2);
    expect(isSettled(s)).toBe(true);
  });

  it('is deterministic', () => {
    const a = pressAndRelease();
    const b = pressAndRelease();
    run(a, 0.25);
    run(b, 0.25);
    expect(outlinePath(a, outline)).toBe(outlinePath(b, outline));
    expect(dropLook(a, outline, false)).toEqual(dropLook(b, outline, false));
  });
});

describe('holdPress', () => {
  it('sinks to a centred dent and settles there, so a busy drop needs no frames', () => {
    const s = createDropState();
    pointerEnter(s, 50, 10);
    holdPress(s);
    expect(isSettled(s)).toBe(false);
    run(s, 1);
    expect(isSettled(s)).toBe(true);
    expect(s.press.x).toBeCloseTo(1, 2);
    expect(s.focusX.x).toBeCloseTo(0, 1);
    const look = dropLook(s, outline, true);
    expect(look.lift).toBeGreaterThan(2);
    expect(look.dent.cx).toBeCloseTo(outline.w / 2 + 30, 0);
  });

  it('springs back through the release bulge once let go', () => {
    const s = createDropState();
    holdPress(s);
    run(s, 1);
    releasePress(s);
    let lowest = Infinity;
    for (let t = 0; t < 0.4; t += 1 / 60) {
      stepDrop(s, outline, 1 / 60);
      lowest = Math.min(lowest, s.press.x);
    }
    expect(lowest).toBeLessThan(-0.05);
    run(s, 2);
    expect(isSettled(s)).toBe(true);
    expect(Math.max(...s.u.map(Math.abs))).toBeLessThan(0.03);
  });

  it('is cleared by a reset', () => {
    const s = createDropState();
    holdPress(s);
    resetDrop(s);
    run(s, 0.5);
    expect(s.press.x).toBe(0);
    expect(isSettled(s)).toBe(true);
  });
});
