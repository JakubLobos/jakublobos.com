import { PAINT_IDS } from '@portfolio/contracts';
import { describe, expect, it } from 'vitest';
import { isPaintId, textValue, tintValue } from './guestbook-paint.ts';

describe('isPaintId', () => {
  it('recognizes exactly the contract paint IDs', () => {
    for (const id of PAINT_IDS) expect(isPaintId(id)).toBe(true);
    expect(isPaintId('green')).toBe(false);
    expect(isPaintId(undefined)).toBe(false);
  });
});

describe('paint values', () => {
  it('resolve a stored API id to the redesign colour tokens', () => {
    expect(tintValue('violet')).toBe('var(--paint-lavender-tint)');
    expect(textValue('yellow')).toBe('var(--paint-mint-text)');
  });
});
