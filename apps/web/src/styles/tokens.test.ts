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
const tokens = parseTokens(tokensCss);

// Families whose every member changes with the theme.
const THEMED =
  /^--(surface-page|ink-|accent|line-|glow-|glass-(top|bottom|highlight|rim)|field-(top|bottom)|chip-(top|bottom))/;

describe('tokens.css', () => {
  it('declares only inside :root, registers nothing and leaves font families to the Fonts API', () => {
    const selectors = stripComments(tokensCss)
      .match(/[^{}]+(?=\{)/g)
      ?.map((s) => s.trim());
    expect(selectors).toEqual([':root']);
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
