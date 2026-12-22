// Stroke icons on a 24px grid, drawn in currentColor by ui/Icon.astro.
interface IconShape {
  paths: readonly string[];
  stroke?: number;
}

export const ICONS = {
  download: {
    paths: [
      'M13.5 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z',
      'M13.5 3v5.5H19',
      'M12 11.5v6',
      'M9.25 14.75L12 17.5l2.75-2.75',
    ],
  },
  'arrow-right': { paths: ['M5 12h14', 'M13 6l6 6-6 6'] },
  'arrow-up': { paths: ['M12 19V5', 'M6 11l6-6 6 6'] },
  'arrow-up-right': { paths: ['M7 17L17 7', 'M8 7h9v9'], stroke: 2.2 },
  mail: {
    paths: [
      'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
      'M22 7l-10 7L2 7',
    ],
  },
  phone: {
    paths: [
      'M21.5 16.6v3a2 2 0 0 1-2.2 2 19.6 19.6 0 0 1-8.6-3 19.3 19.3 0 0 1-6-6 19.6 19.6 0 0 1-3-8.7A2 2 0 0 1 3.7 1.7h3a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L7.7 9.6a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7a2 2 0 0 1 1.7 2z',
    ],
  },
  github: {
    paths: [
      'M9 19c-4.5 1.4-4.5-2.3-6.3-2.8',
      'M15 22v-3.6a3.2 3.2 0 0 0-.9-2.4c3-.34 6.1-1.46 6.1-6.6a5.1 5.1 0 0 0-1.4-3.5 4.8 4.8 0 0 0-.1-3.5s-1.1-.34-3.6 1.33a12.5 12.5 0 0 0-6.5 0C6.1 2.06 5 2.4 5 2.4a4.8 4.8 0 0 0-.1 3.5 5.1 5.1 0 0 0-1.4 3.5c0 5.1 3.1 6.26 6.1 6.6a3.2 3.2 0 0 0-.9 2.4V22',
    ],
  },
  linkedin: {
    paths: [
      'M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z',
      'M2 9h4v12H2z',
      'M2 4a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    ],
  },
  copy: {
    paths: [
      'M11 9h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z',
      'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
    ],
  },
  check: { paths: ['M5 12.5l4.5 4.5L19 7'], stroke: 2.6 },
  close: { paths: ['M18 6L6 18', 'M6 6l12 12'] },
  menu: { paths: ['M4 7h16', 'M4 12h16', 'M4 17h10'] },
  sun: {
    paths: [
      'M7.8 12a4.2 4.2 0 1 0 8.4 0 4.2 4.2 0 1 0-8.4 0',
      'M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6',
    ],
  },
  moon: { paths: ['M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'] },
} as const satisfies Record<string, IconShape>;

export type IconName = keyof typeof ICONS;

export const ICON_NAMES = Object.keys(ICONS) as IconName[];
