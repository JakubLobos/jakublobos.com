import { PAINT_IDS } from '@portfolio/contracts';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAINT_ORDER, PAINTS, PICKER_DEFAULT, PICKER_ORDER } from './paints.ts';

const tokensCss = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');

describe('paints', () => {
  it('covers exactly the contract paint IDs', () => {
    expect(PAINT_ORDER).toEqual(PAINT_IDS);
    expect([...PICKER_ORDER].sort()).toEqual([...PAINT_IDS].sort());
    expect(Object.keys(PAINTS).sort()).toEqual([...PAINT_IDS].sort());
  });

  it('maps the API ids onto the redesign colours, in the picker order', () => {
    expect(PICKER_ORDER.map((id) => PAINTS[id].tone)).toEqual([
      'sky',
      'lavender',
      'peach',
      'blush',
      'mint',
      'ink',
    ]);
    expect(PAINTS[PICKER_DEFAULT].tone).toBe('peach');
  });

  it('points every paint at tokens that exist in tokens.css', () => {
    for (const id of PAINT_IDS) {
      const { swatchVar, tintVar, textVar, labelKey } = PAINTS[id];
      for (const name of [swatchVar, tintVar, textVar]) expect(tokensCss).toContain(`${name}:`);
      expect(labelKey).toBe(`guestbook.paint.${id}`);
    }
  });
});
