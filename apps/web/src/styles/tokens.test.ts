import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const stripComments = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '');

function parseTokens(source: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const m of stripComments(source).matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    const [, name, value] = m;
    if (name && value) map.set(name, value.trim().replace(/\s+/g, ' '));
  }
  return map;
}

const tokensCss = read('./tokens.css');
const legacyCss = read('./legacy-tokens.css');
const tokens = parseTokens(tokensCss);
const legacy = parseTokens(legacyCss);

// Old values the current components rely on until T14; they must not drift.
const legacyExpected: Record<string, string> = {
  '--color-bg': '#f7f7f6',
  '--color-surface': '#fbfbfa',
  '--color-ink': '#2b2b2b',
  '--color-text-muted': '#717170',
  '--color-primary': '#2a64e0',
  '--color-danger': '#c23b4c',
  '--color-grid': '#ececea',
  '--paint-red': '#e05a6a',
  '--paint-blue-tint': 'rgb(46 136 208 / 0.32)',
  '--text-display': 'clamp(2.5rem, 6vw, 4.25rem)',
  '--text-body': '0.9375rem',
  '--grid-cell-w': '235px',
  '--radius-sketch': '255px 15px 225px 15px / 15px 225px 15px 255px',
  '--shadow-dialog': '0 10px 0 var(--color-ink)',
  '--duration-hover': '150ms',
  '--ease-spring': 'cubic-bezier(0.3, 1.6, 0.5, 1)',
};

// Families whose every member changes with the theme.
const THEMED =
  /^--(surface-page|ink-|accent|line-|glow-|glass-(top|bottom|highlight|rim)|field-(top|bottom)|chip-(top|bottom))/;

describe('legacy-tokens.css', () => {
  it.each(Object.entries(legacyExpected))('%s = %s', (name, value) => {
    expect(legacy.get(name)).toBe(value);
  });

  it('keeps all six paints and tints in the documented order', () => {
    const order = [...legacy.keys()].filter((k) => /^--paint-[a-z]+$/.test(k));
    expect(order).toEqual(
      ['red', 'coral', 'yellow', 'purple', 'violet', 'blue'].map((p) => `--paint-${p}`),
    );
    for (const p of order) expect(legacy.has(`${p}-tint`)).toBe(true);
  });
});

describe('tokens.css', () => {
  it('shares no name with legacy-tokens.css', () => {
    expect([...tokens.keys()].filter((name) => legacy.has(name))).toEqual([]);
  });

  it('declares only inside :root, registers nothing and leaves font families to the Fonts API', () => {
    for (const css of [tokensCss, legacyCss]) {
      const selectors = stripComments(css)
        .match(/[^{}]+(?=\{)/g)
        ?.map((s) => s.trim());
      expect(selectors).toEqual([':root']);
    }
    expect(tokensCss).not.toContain('@property');
    expect([...tokens.keys()].filter((k) => k.startsWith('--font-'))).toEqual([]);
  });

  it('gives every themed colour a light-dark() pair', () => {
    const themed = [...tokens].filter(([name]) => THEMED.test(name));
    expect(themed.length).toBeGreaterThan(20);
    expect(themed.filter(([, value]) => !value.startsWith('light-dark(')).map(([n]) => n)).toEqual(
      [],
    );
  });

  it('matches the theme-color metas in Seo.astro', () => {
    const seo = read('../components/seo/Seo.astro');
    const meta = (scheme: string) =>
      new RegExp(`media="\\(prefers-color-scheme: ${scheme}\\)" content="(#[0-9a-f]{6})"`).exec(
        seo,
      )?.[1];
    expect(tokens.get('--surface-page')).toBe(`light-dark(${meta('light')}, ${meta('dark')})`);
  });
});
