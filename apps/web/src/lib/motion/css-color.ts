/** Straight (not premultiplied) RGBA, each channel 0–1. */
export type Rgba = readonly [number, number, number, number];

const NUMBER = String.raw`[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?%?`;
const RGB = new RegExp(
  String.raw`^rgba?\(\s*(${NUMBER})[\s,]+(${NUMBER})[\s,]+(${NUMBER})(?:\s*[,/]\s*(${NUMBER}))?\s*\)$`,
  'i',
);
const SRGB = new RegExp(
  String.raw`^color\(\s*srgb\s+(${NUMBER})\s+(${NUMBER})\s+(${NUMBER})(?:\s*/\s*(${NUMBER}))?\s*\)$`,
  'i',
);

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

function channel(text: string, scale: number): number {
  const value = parseFloat(text);
  return clamp01(text.endsWith('%') ? value / 100 : value / scale);
}

/**
 * Parses a computed colour (`getComputedStyle(…).color`): browsers serialise it as rgb()/rgba(),
 * or as color(srgb …) for some inputs. Anything else gives null.
 */
export function parseCssColor(value: string): Rgba | null {
  const text = value.trim();
  const rgb = RGB.exec(text);
  const srgb = rgb ? null : SRGB.exec(text);
  const match = rgb ?? srgb;
  if (!match) return null;
  const scale = rgb ? 255 : 1;
  const [, r = '', g = '', b = '', a] = match;
  return [
    channel(r, scale),
    channel(g, scale),
    channel(b, scale),
    a === undefined ? 1 : channel(a, 1),
  ];
}
