import { describe, expect, it } from 'vitest';
import { quoteSize } from './guestbook-quote.ts';

describe('quoteSize', () => {
  it('steps down at 34 and 70 characters', () => {
    expect(quoteSize(0)).toBe('lg');
    expect(quoteSize(33)).toBe('lg');
    expect(quoteSize(34)).toBe('md');
    expect(quoteSize(69)).toBe('md');
    expect(quoteSize(70)).toBe('sm');
    expect(quoteSize(120)).toBe('sm');
  });
});
