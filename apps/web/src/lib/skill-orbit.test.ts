import { describe, expect, it } from 'vitest';
import { arcPath, placeOnRing, splitArc } from './skill-orbit.ts';

describe('placeOnRing', () => {
  it('starts at the offset and spreads chips evenly', () => {
    expect(placeOnRing(4, { radius: 40, offset: -90 })).toEqual([
      { x: 50, y: 10 },
      { x: 90, y: 50 },
      { x: 50, y: 90 },
      { x: 10, y: 50 },
    ]);
  });

  it('keeps every chip on the ring', () => {
    for (const { x, y } of placeOnRing(7, { radius: 35, offset: -54 })) {
      expect(Math.hypot(x - 50, y - 50)).toBeCloseTo(35, 1);
    }
  });

  it('places nothing for an empty ring', () => {
    expect(placeOnRing(0, { radius: 20, offset: 0 })).toEqual([]);
  });
});

describe('splitArc', () => {
  it('keeps the order and gives the upper arc the odd one', () => {
    expect(splitArc(['a', 'b', 'c', 'd', 'e'])).toEqual({
      top: ['a', 'b', 'c'],
      bottom: ['d', 'e'],
    });
    expect(splitArc(['a', 'b'])).toEqual({ top: ['a'], bottom: ['b'] });
    expect(splitArc(['a'])).toEqual({ top: ['a'], bottom: [] });
  });
});

describe('arcPath', () => {
  it('runs left to right over the top or under the bottom', () => {
    expect(arcPath(88, 'top')).toBe('M 112 200 A 88 88 0 0 1 288 200');
    expect(arcPath(88, 'bottom')).toBe('M 112 200 A 88 88 0 0 0 288 200');
  });
});
