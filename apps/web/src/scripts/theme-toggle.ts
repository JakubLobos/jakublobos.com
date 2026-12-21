import {
  effectiveTheme,
  nextTheme,
  readTheme,
  THEME_KEY,
  writeTheme,
  type Theme,
  type ThemeStorage,
} from '../lib/theme.ts';

// Reading `localStorage` itself throws when site data is blocked; the choice then lives for the page only.
function pageStorage(): ThemeStorage {
  try {
    return localStorage;
  } catch {
    return { getItem: () => null, setItem: () => undefined };
  }
}

const storage = pageStorage();
const root = document.documentElement;
const system = matchMedia('(prefers-color-scheme: dark)');
const toggles = document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]');
let stored: Theme | null = readTheme(storage);

function apply(): void {
  const theme = effectiveTheme(stored, system.matches);
  root.dataset.theme = theme;
  for (const toggle of toggles) toggle.setAttribute('aria-pressed', String(theme === 'dark'));
}

for (const toggle of toggles) {
  toggle.addEventListener('click', () => {
    stored = nextTheme(effectiveTheme(stored, system.matches));
    writeTheme(storage, stored);
    apply();
  });
  // Hidden in the HTML so it never shows without JS.
  toggle.hidden = false;
}

system.addEventListener('change', apply);
// A choice made in another tab applies here too (`key` is null when storage was cleared).
addEventListener('storage', ({ key }) => {
  if (key !== THEME_KEY && key !== null) return;
  stored = readTheme(storage);
  apply();
});

apply();
