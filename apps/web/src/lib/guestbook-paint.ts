import { PAINT_IDS, type PaintId } from '@portfolio/contracts';
import { PAINTS } from './paints.ts';

export function isPaintId(value: unknown): value is PaintId {
  return PAINT_IDS.some((id) => id === value);
}

/** Text colour in the paint, readable on the guestbook background in both themes. */
export function textValue(paint: PaintId): string {
  return `var(${PAINTS[paint].textVar})`;
}
