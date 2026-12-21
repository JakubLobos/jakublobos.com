import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  effectiveTheme,
  nextTheme,
  parseTheme,
  readTheme,
  THEME_KEY,
  writeTheme,
  type ThemeStorage,
} from './theme.ts';

function memoryStorage(initial: string | null = null): ThemeStorage & { value: string | null } {
  const storage = {
    value: initial,
    getItem: () => storage.value,
    setItem: (_key: string, value: string) => {
      storage.value = value;
    },
  };
  return storage;
}

const blocked: ThemeStorage = {
  getItem: () => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('QuotaExceededError');
  },
};

describe('parseTheme', () => {
  it.each(['light', 'dark'] as const)('accepts %s', (value) => {
    expect(parseTheme(value)).toBe(value);
  });

  it.each([null, undefined, '', 'Dark', 'system', '1', 0])('ignores %j', (value) => {
    expect(parseTheme(value)).toBeNull();
  });
});

describe('readTheme and writeTheme', () => {
  it('round-trips a choice', () => {
    const storage = memoryStorage();
    expect(writeTheme(storage, 'dark')).toBe(true);
    expect(readTheme(storage)).toBe('dark');
  });

  it('treats garbage and blocked storage as no choice', () => {
    expect(readTheme(memoryStorage('purple'))).toBeNull();
    expect(readTheme(blocked)).toBeNull();
    expect(writeTheme(blocked, 'light')).toBe(false);
  });
});

describe('effectiveTheme and nextTheme', () => {
  it('follows the system only without a stored choice', () => {
    expect(effectiveTheme(null, true)).toBe('dark');
    expect(effectiveTheme(null, false)).toBe('light');
    expect(effectiveTheme('light', true)).toBe('light');
    expect(effectiveTheme('dark', false)).toBe('dark');
  });

  it('flips the effective theme', () => {
    expect(nextTheme('light')).toBe('dark');
    expect(nextTheme('dark')).toBe('light');
  });
});

describe('the no-flash script in BaseLayout', () => {
  const layout = readFileSync(new URL('../layouts/BaseLayout.astro', import.meta.url), 'utf8');

  it('reads the same key and accepts the same values', () => {
    const inline = /<script is:inline data-theme-init>([\s\S]*?)<\/script>/.exec(layout)?.[1];
    expect(inline).toBeDefined();
    expect(inline).toContain(`'${THEME_KEY}'`);
    expect(inline).toContain(`'light'`);
    expect(inline).toContain(`'dark'`);
  });
});
