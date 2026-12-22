// Light and dark theme choice. No stored choice means "follow the system".
// The inline script in layouts/BaseLayout.astro repeats the key and the values; theme.test.ts
// keeps the two in step.
export type Theme = 'light' | 'dark';

export const THEME_KEY = 'jl-theme';

export interface ThemeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function parseTheme(value: unknown): Theme | null {
  return value === 'light' || value === 'dark' ? value : null;
}

/** Blocked storage and unknown values both mean no choice. */
export function readTheme(storage: ThemeStorage): Theme | null {
  try {
    return parseTheme(storage.getItem(THEME_KEY));
  } catch {
    return null;
  }
}

/** Returns whether the choice was persisted; the caller applies it either way. */
export function writeTheme(storage: ThemeStorage, theme: Theme): boolean {
  try {
    storage.setItem(THEME_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

export function effectiveTheme(stored: Theme | null, systemDark: boolean): Theme {
  return stored ?? (systemDark ? 'dark' : 'light');
}

export function nextTheme(current: Theme): Theme {
  return current === 'dark' ? 'light' : 'dark';
}
