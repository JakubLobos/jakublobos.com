import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

// axe cannot resolve text over gradients and glass, so a clean axe run says little about
// contrast. This checks the text and surface pairs of the Skeuo design straight from tokens.css,
// per theme: each light-dark() pair is split, and translucent colours are composited first.
type Side = 'light' | 'dark';
type Rgba = readonly [number, number, number, number];

const tokens = new Map<string, string>();
for (const [, name, value] of readFileSync(
  new URL('../apps/web/src/styles/tokens.css', import.meta.url),
  'utf8',
)
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
  if (name !== undefined && value !== undefined) tokens.set(name, value.trim());
}

/** Splits on commas outside parentheses. */
function splitTop(list: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of list) {
    if (char === '(') depth++;
    if (char === ')') depth--;
    if (char === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else current += char;
  }
  return [...parts, current.trim()];
}

function token(name: string): string {
  const value = tokens.get(name);
  if (value === undefined) throw new Error(`token missing from tokens.css: ${name}`);
  return value;
}

function color(value: string, side: Side): Rgba {
  const text = value.trim();
  const ref = /^var\((--[\w-]+)\)$/.exec(text)?.[1];
  if (ref !== undefined) return color(token(ref), side);
  const pair = /^light-dark\(([\s\S]+)\)$/.exec(text)?.[1];
  if (pair !== undefined) {
    const [light, dark] = splitTop(pair);
    if (light === undefined || dark === undefined) throw new Error(`bad pair: ${text}`);
    return color(side === 'light' ? light : dark, side);
  }
  if (text === 'transparent') return [0, 0, 0, 0];
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text)?.[1];
  if (hex !== undefined) {
    const full = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex;
    const channel = (i: number) => parseInt(full.slice(i, i + 2), 16);
    return [channel(0), channel(2), channel(4), 1];
  }
  const rgb = /^rgb\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+))?\s*\)$/.exec(text);
  if (rgb !== null) {
    const [, r, g, b, a] = rgb;
    return [Number(r), Number(g), Number(b), a === undefined ? 1 : Number(a)];
  }
  throw new Error(`unsupported colour: ${text}`);
}

function over(top: Rgba, base: Rgba): Rgba {
  const mix = (i: 0 | 1 | 2) => top[i] * top[3] + base[i] * (1 - top[3]);
  return [mix(0), mix(1), mix(2), 1];
}

function luminance([r, g, b]: Rgba): number {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(foreground: Rgba, background: Rgba): number {
  const fg = over(foreground, background);
  const [hi, lo] = [luminance(fg), luminance(background)].sort((a, b) => b - a);
  return (hi! + 0.05) / (lo! + 0.05);
}

/** The colour stops of a gradient token, optionally only those at or past `from` percent. */
function stops(name: string, side: Side, from = 0): Rgba[] {
  const body = /linear-gradient\(([\s\S]*)\)/.exec(token(name))?.[1];
  if (body === undefined) throw new Error(`${name} is not a linear gradient`);
  return splitTop(body)
    .slice(1)
    .map((stop) => /^([\s\S]+?)\s+([\d.]+)%$/.exec(stop))
    .filter((match) => match !== null && Number(match[2]) >= from)
    .map((match) => color(match![1]!, side));
}

interface Surface {
  name: string;
  colours: (side: Side) => Rgba[];
}

const solid = (name: string): Surface => ({ name, colours: (side) => [color(token(name), side)] });
/** A translucent two-stop fill over each of the given backdrops. */
const glassOver = (top: string, bottom: string, backdrop: Surface): Surface => ({
  name: `${top}/${bottom} over ${backdrop.name}`,
  colours: (side) =>
    backdrop
      .colours(side)
      .flatMap((base) => [top, bottom].map((t) => over(color(token(t), side), base))),
});
/** Each translucent fill on its own over every colour of the backdrop. */
const fillsOver = (fills: string[], backdrop: Surface): Surface => ({
  name: `${fills.join('/')} over ${backdrop.name}`,
  colours: (side) =>
    backdrop.colours(side).flatMap((base) => fills.map((f) => over(color(token(f), side), base))),
});
const gradient = (name: string, from = 0): Surface => ({
  name: from > 0 ? `${name} from ${from}%` : name,
  colours: (side) => stops(name, side, from),
});

const page = solid('--surface-page');
const experience = gradient('--gradient-experience');
const skills = gradient('--gradient-skills');
const outside = gradient('--gradient-outside');
const guestbook = gradient('--gradient-guestbook');
const menu = gradient('--gradient-menu');
const GLASS = [
  glassOver('--glass-top', '--glass-bottom', page),
  glassOver('--field-top', '--field-bottom', page),
  glassOver('--field-top-hover', '--field-bottom-hover', page),
  glassOver('--field-top-focus', '--field-bottom-focus', page),
  glassOver('--chip-top', '--chip-bottom', page),
];
// The contact sky is painted outside its night scope, so it keeps the page theme's stops; its
// copy sits below the warm fade at the top.
const nightSky: Surface = {
  name: '--gradient-contact from 38% (both themes)',
  colours: () => [
    ...stops('--gradient-contact', 'light', 38),
    ...stops('--gradient-contact', 'dark', 38),
  ],
};
const NIGHT_SURFACES: Surface[] = [
  page,
  nightSky,
  glassOver('--night-glass-top', '--night-glass-bottom', nightSky),
  glassOver('--field-top', '--field-bottom', nightSky),
  glassOver('--field-top-hover', '--field-bottom-hover', nightSky),
  glassOver('--field-top-focus', '--field-bottom-focus', nightSky),
];

// Drop buttons sit on the page, the section gradients and the night sky; each label is checked
// on every stop of its own drop.
const BUTTON_BACKDROPS = [page, experience, guestbook];
const PAINT_TEXT = ['sky', 'lavender', 'peach', 'blush', 'mint', 'ink'].map(
  (tone) => `--paint-${tone}-text`,
);
const dropChecks = (scope: string, side: Side, backdrops: Surface[]): Check[] => [
  ...check(
    scope,
    side,
    ['--drop-blue-ink'],
    backdrops.map((b) =>
      fillsOver(['--drop-blue-top', '--drop-blue-mid', '--drop-blue-bottom'], b),
    ),
    4.5,
  ),
  ...check(
    scope,
    side,
    ['--drop-clear-ink'],
    backdrops.map((b) =>
      fillsOver(['--drop-clear-top', '--drop-clear-mid', '--drop-clear-bottom'], b),
    ),
    4.5,
  ),
  ...check(
    scope,
    side,
    ['--ink-primary'],
    backdrops.map((b) => fillsOver(['--surface-drop-busy'], b)),
    4.5,
  ),
  ...check(
    scope,
    side,
    ['--drop-done-ink'],
    [solid('--drop-done-top'), solid('--drop-done-bottom')],
    4.5,
  ),
];

// 4.5:1 for body and small text, 3:1 for large text and UI (separators, focus ring).
const TEXT = ['--ink-primary', '--ink-body', '--ink-subtle', '--ink-label', '--ink-strong'];
const BODY = [...TEXT, '--ink-danger', '--accent'];
const UI = ['--ink-faint', '--focus-color'];

interface Check {
  pair: string;
  minimum: number;
  actual: number;
}

function check(
  scope: string,
  side: Side,
  fgs: string[],
  surfaces: Surface[],
  minimum: number,
): Check[] {
  return fgs.flatMap((fg) =>
    surfaces.flatMap((surface) =>
      surface.colours(side).map((bg) => ({
        pair: `${scope}: ${fg} on ${surface.name}`,
        minimum,
        actual: Number(contrast(color(token(fg), side), bg).toFixed(2)),
      })),
    ),
  );
}

// Each role is checked on the surfaces the design puts it on.
const CHECKS: Check[] = [
  ...(['light', 'dark'] as const).flatMap((side) => [
    ...check(
      side,
      side,
      [...TEXT, '--ink-danger'],
      [page, experience, skills, outside, guestbook, ...GLASS],
      4.5,
    ),
    ...check(side, side, ['--accent'], [page, experience, skills, outside, ...GLASS], 4.5),
    ...check(side, side, ['--ink-primary', '--ink-label'], [menu], 4.5),
    ...check(
      side,
      side,
      ['--ink-faint'],
      [page, experience, skills, outside, guestbook, ...GLASS],
      3,
    ),
    ...check(
      side,
      side,
      ['--focus-color'],
      [page, experience, skills, outside, guestbook, menu, ...GLASS],
      3,
    ),
    ...dropChecks(side, side, BUTTON_BACKDROPS),
    // Paint-coloured text (the guestbook quote) uses the -text variants, never the pastels.
    ...check(side, side, PAINT_TEXT, [guestbook], 4.5),
    // The hero's title is large; its caption is small mono over the lower sky.
    ...check(side, side, ['--ink-primary'], [gradient('--gradient-sky')], 3),
    ...check(side, side, ['--ink-label', '--ink-primary'], [gradient('--gradient-sky', 52)], 4.5),
  ]),
  // A night scope resolves the dark side in either theme; the large heading starts higher up.
  ...check('night', 'dark', BODY, NIGHT_SURFACES, 4.5),
  ...check('night', 'dark', UI, NIGHT_SURFACES, 3),
  ...dropChecks('night', 'dark', [nightSky]),
  ...(['light', 'dark'] as const).flatMap((side) =>
    stops('--gradient-contact', side, 10).map((bg) => ({
      pair: `night heading on the ${side} contact sky from 10%`,
      minimum: 3,
      actual: Number(contrast(color(token('--ink-primary'), 'dark'), bg).toFixed(2)),
    })),
  ),
];

test('@contrast Skeuo text and UI pairs meet WCAG AA in both themes and at night', ({
  browserName,
}, testInfo) => {
  // Pure computation, no browser: one project is enough.
  test.skip(testInfo.project.name !== 'chromium-desktop', `${browserName} project: runs once`);

  expect(CHECKS.length).toBeGreaterThan(100);
  expect(CHECKS.filter(({ actual, minimum }) => actual < minimum)).toEqual([]);
});
