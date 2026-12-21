import { describe, expect, it } from 'vitest';
import {
  needsRedraw,
  parsePlacement,
  pickHost,
  planetAngle,
  planetBufferSize,
  PLANET_TEXTURE,
} from './planet.ts';

describe('planetAngle', () => {
  it('starts at rest and swings ±0.3 rad over 100 s', () => {
    expect(planetAngle(0)).toBe(0);
    expect(planetAngle(25)).toBeCloseTo(0.3);
    expect(planetAngle(75)).toBeCloseTo(-0.3);
  });
});

describe('planetBufferSize', () => {
  it('caps the DPR at 1.5 and keeps the texture aspect', () => {
    expect(planetBufferSize(1000, 3, 2260)).toEqual({ width: 1500, height: 909 });
  });

  it('never exceeds the texture width', () => {
    expect(planetBufferSize(2300, 2, 1600).width).toBe(1600);
  });

  it('stays drawable at zero width', () => {
    expect(planetBufferSize(0, 1, 2260).width).toBe(2);
  });
});

describe('needsRedraw', () => {
  const width = PLANET_TEXTURE.width;

  it('waits until the surface moves half a device pixel', () => {
    expect(needsRedraw(0, 0.0004, width)).toBe(false);
    expect(needsRedraw(0, 0.0006, width)).toBe(true);
  });
});

describe('pickHost', () => {
  it('picks the most visible host and ignores hidden ones', () => {
    expect(
      pickHost([
        { visible: true, area: 10 },
        { visible: true, area: 30 },
        { visible: false, area: 99 },
      ]),
    ).toBe(1);
    expect(pickHost([{ visible: false, area: 0 }])).toBe(-1);
  });
});

describe('parsePlacement', () => {
  it('defaults to the hero', () => {
    expect(parsePlacement('footer')).toBe('footer');
    expect(parsePlacement(undefined)).toBe('hero');
  });
});
