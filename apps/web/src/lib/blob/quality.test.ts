import { describe, expect, it } from 'vitest';
import { FrameBudget, initialTier, QUALITY_TIERS } from './quality.ts';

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
