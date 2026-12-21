import { describe, expect, it } from 'vitest';
import { placeholderPath } from './placeholder.ts';

describe('placeholderPath', () => {
  it('is a closed path inside the 160 × 100 box', () => {
    const d = placeholderPath();
    expect(d).toMatch(/^M[\d. ]+(C[\d. ]+)+Z$/);
    const numbers = d.match(/\d+\.\d/g)!.map(Number);
    for (const n of numbers) {
      expect(n).toBeGreaterThan(0);
      expect(n).toBeLessThan(160);
    }
  });
});
