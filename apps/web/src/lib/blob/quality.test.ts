import { describe, expect, it } from 'vitest';
import {
  FrameBudget,
  initialTier,
  parseBlobRes,
  QUALITY_TIERS,
  qualityFor,
  withRes,
} from './quality.ts';

describe('initialTier', () => {
  it('starts strong devices at full quality and weak ones lower', () => {
    expect(initialTier({ cores: 8, memory: 8 })).toBe(0);
    expect(initialTier({})).toBe(0);
    expect(initialTier({ cores: 4 })).toBe(1);
    expect(initialTier({ cores: 8, memory: 2 })).toBe(1);
    expect(initialTier({ cores: 2 })).toBe(2);
    expect(initialTier({ memory: 0.5 })).toBe(QUALITY_TIERS.length - 1);
  });
});

describe('FrameBudget', () => {
  it('reports a sustained slow average once per window', () => {
    const budget = new FrameBudget();
    const answers = Array.from({ length: 60 }, () => budget.record(30));
    expect(answers.filter(Boolean)).toHaveLength(1);
    expect(answers.at(-1)).toBe(true);
  });

  it('ignores fast frames and long pauses', () => {
    const budget = new FrameBudget();
    for (let i = 0; i < 200; i++) expect(budget.record(i % 10 === 0 ? 500 : 16.7)).toBe(false);
  });
});

describe('per-blob resolution', () => {
  it('accepts a share in (0, 1] and falls back to full resolution', () => {
    expect(parseBlobRes('0.4')).toBe(0.4);
    expect(parseBlobRes('1')).toBe(1);
    for (const bad of [undefined, '', '0', '-0.5', '1.5', 'NaN', 'big']) {
      expect(parseBlobRes(bad)).toBe(1);
    }
  });

  it('shrinks the density buffer on every tier and leaves the pixel ratio alone', () => {
    expect(withRes(qualityFor(0), 0.4)).toEqual({ bufferScale: 0.4, maxPixelRatio: 2 });
    expect(withRes(qualityFor(2), 0.4)).toEqual({ bufferScale: 0.2, maxPixelRatio: 1 });
    expect(withRes(qualityFor(1), 1)).toBe(qualityFor(1));
  });
});
