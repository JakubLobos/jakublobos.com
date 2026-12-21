import { describe, expect, it } from 'vitest';
import { parseCssColor } from './css-color.ts';

describe('parseCssColor', () => {
  it.each([
    ['rgb(255, 0, 51)', [1, 0, 0.2, 1]],
    ['rgba(255, 255, 255, 0.5)', [1, 1, 1, 0.5]],
    ['rgb(255 255 255 / 0.25)', [1, 1, 1, 0.25]],
    ['rgb(100% 0% 50% / 50%)', [1, 0, 0.5, 0.5]],
    ['color(srgb 1 0.5 0 / 0.4)', [1, 0.5, 0, 0.4]],
    ['color(srgb 0 0 1)', [0, 0, 1, 1]],
  ])('%s', (input, expected) => {
    const got = parseCssColor(input);
    expect(got).not.toBeNull();
    got!.forEach((v, i) => {
      expect(v).toBeCloseTo(expected[i]!, 5);
    });
  });

  it.each(['', 'red', 'light-dark(#fff, #000)', 'rgb(1, 2)', 'color(display-p3 1 0 0)'])(
    'rejects %j',
    (input) => {
      expect(parseCssColor(input)).toBeNull();
    },
  );
});
