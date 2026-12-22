import { describe, expect, it } from 'vitest';
import { parseBlobShape, SHAPE_HEIGHT, SHAPE_KEYS, SHAPE_WIDTH, shapePoints } from './shapes.ts';

describe('shapePoints', () => {
  it.each(SHAPE_KEYS)('%s has enough points, all inside the box', (key) => {
    const pts = shapePoints(key);
    expect(pts.length % 2).toBe(0);
    expect(pts.length / 2).toBeGreaterThan(150);
    for (let i = 0; i < pts.length; i += 2) {
      expect(pts[i]).toBeGreaterThanOrEqual(0);
      expect(pts[i]).toBeLessThanOrEqual(SHAPE_WIDTH);
      expect(pts[i + 1]).toBeGreaterThanOrEqual(0);
      expect(pts[i + 1]).toBeLessThanOrEqual(SHAPE_HEIGHT);
    }
  });

  it('is cached and deterministic', () => {
    expect(shapePoints('panel')).toBe(shapePoints('panel'));
    const copy = [...shapePoints('rails')];
    expect([...shapePoints('rails')]).toEqual(copy);
  });

  it('gives each shape its own drawing', () => {
    const sizes = new Set(SHAPE_KEYS.map((k) => shapePoints(k).length));
    expect(sizes.size).toBeGreaterThan(SHAPE_KEYS.length / 2);
  });
});

describe('parseBlobShape', () => {
  it('accepts the known keys and the plain blob only', () => {
    expect(parseBlobShape('user')).toBe('user');
    expect(parseBlobShape('blob')).toBe('blob');
    expect(parseBlobShape('nope')).toBeNull();
    expect(parseBlobShape(null)).toBeNull();
  });
});

describe('notfound', () => {
  it('draws three glyphs with clear gaps between them', () => {
    const pts = shapePoints('notfound');
    const xs = Array.from({ length: pts.length / 2 }, (_, i) => pts[i * 2] ?? 0);
    expect(xs.some((x) => x > 55 && x < 60)).toBe(false);
    expect(xs.some((x) => x > 98 && x < 105)).toBe(false);
    for (const [lo, hi] of [
      [0, 55],
      [60, 98],
      [105, SHAPE_WIDTH],
    ] as const) {
      expect(xs.filter((x) => x >= lo && x <= hi).length).toBeGreaterThan(80);
    }
  });
});
