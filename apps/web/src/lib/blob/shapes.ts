// The blob's illustrations as point clouds. Units: a 160 × 100 box, y down. The particles of the
// physics take these points as targets, so the sampling density decides how solid a stroke looks.

export const SHAPE_WIDTH = 160;
export const SHAPE_HEIGHT = 100;
/** Distance between samples along a stroke. */
const SPACING = 1.55;
const FILL_SPACING = SPACING * 0.95;

export const SHAPE_KEYS = [
  'panel',
  'shop',
  'ab',
  'live',
  'chat',
  'match',
  'pair',
  'form',
  'secure',
  'user',
  'uiux',
  'rails',
  'notfound',
] as const;
export type ShapeKey = (typeof SHAPE_KEYS)[number];
/** What a blob can show: an illustration or the plain blob. */
export type BlobShape = ShapeKey | 'blob';

export function parseBlobShape(value: string | null | undefined): BlobShape | null {
  if (value === 'blob') return 'blob';
  return (SHAPE_KEYS as readonly string[]).includes(value ?? '') ? (value as ShapeKey) : null;
}

type Pt = readonly [number, number];

class Pen {
  readonly out: number[] = [];

  point(x: number, y: number): void {
    this.out.push(x, y);
  }

  line(x1: number, y1: number, x2: number, y2: number): void {
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / SPACING));
    for (let i = 0; i <= n; i++) this.point(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n);
  }

  /** Interior samples only: callers join arcs to lines that already hold the end points. */
  arc(cx: number, cy: number, r: number, a0: number, a1: number): void {
    const n = Math.max(1, Math.round((Math.abs(a1 - a0) * r) / SPACING));
    for (let i = 1; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      this.point(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
  }

  circle(cx: number, cy: number, r: number): void {
    this.arc(cx, cy, r, 0, Math.PI * 2);
    this.point(cx + r, cy);
  }

  rect(x: number, y: number, w: number, h: number, radius = 0): void {
    const r = Math.min(radius, w / 2, h / 2);
    this.line(x + r, y, x + w - r, y);
    this.line(x + w, y + r, x + w, y + h - r);
    this.line(x + w - r, y + h, x + r, y + h);
    this.line(x, y + h - r, x, y + r);
    if (r > 0) {
      this.arc(x + w - r, y + r, r, -Math.PI / 2, 0);
      this.arc(x + w - r, y + h - r, r, 0, Math.PI / 2);
      this.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
      this.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
    }
  }

  fill(x: number, y: number, w: number, h: number, radius = 0): void {
    const r = Math.min(radius, w / 2, h / 2);
    for (let yy = y; yy <= y + h + 0.01; yy += FILL_SPACING) {
      for (let xx = x; xx <= x + w + 0.01; xx += FILL_SPACING) {
        const dx = Math.max(x + r - xx, 0, xx - (x + w - r));
        const dy = Math.max(y + r - yy, 0, yy - (y + h - r));
        if (dx * dx + dy * dy <= r * r + 0.01) this.point(xx, yy);
      }
    }
    if (w > 2 && h > 2) this.rect(x, y, w, h, r);
  }

  dot(cx: number, cy: number, r: number): void {
    for (let yy = -r; yy <= r; yy += FILL_SPACING) {
      for (let xx = -r; xx <= r; xx += FILL_SPACING) {
        if (xx * xx + yy * yy <= r * r + 0.3) this.point(cx + xx, cy + yy);
      }
    }
    if (r < FILL_SPACING) this.point(cx, cy);
    else if (r >= 3) this.circle(cx, cy, r);
  }

  tri(a: Pt, b: Pt, c: Pt): void {
    const side = (p: Pt, q: Pt, x: number, y: number): number =>
      (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
    const minX = Math.min(a[0], b[0], c[0]);
    const maxX = Math.max(a[0], b[0], c[0]);
    const minY = Math.min(a[1], b[1], c[1]);
    const maxY = Math.max(a[1], b[1], c[1]);
    for (let yy = minY; yy <= maxY; yy += FILL_SPACING) {
      for (let xx = minX; xx <= maxX; xx += FILL_SPACING) {
        const s1 = side(a, b, xx, yy);
        const s2 = side(b, c, xx, yy);
        const s3 = side(c, a, xx, yy);
        if ((s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0)) this.point(xx, yy);
      }
    }
  }

  poly(pts: readonly Pt[]): void {
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i];
      const q = pts[i + 1];
      if (p && q) this.line(p[0], p[1], q[0], q[1]);
    }
  }

  /** Cubic Bézier; the 1.25 allows for the curve being longer than its chord. */
  bez(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    x3: number,
    y3: number,
  ): void {
    const n = Math.max(2, Math.round((Math.hypot(x3 - x0, y3 - y0) * 1.25) / SPACING));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      this.point(
        u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
        u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
      );
    }
  }
}

const DRAW: Record<ShapeKey, (o: Pen) => void> = {
  // A dashboard: sidebar, tabs with cards and a line chart.
  panel(o) {
    o.rect(10, 10, 140, 80, 7);
    o.line(42, 10, 42, 90);
    o.fill(17, 22, 19, 6, 3);
    for (let i = 1; i < 4; i++) o.line(20, 25 + i * 11, i === 2 ? 30 : 33, 25 + i * 11);
    o.line(52, 21, 76, 21);
    o.dot(139, 21, 3);
    for (let c = 0; c < 3; c++) {
      const x = 52 + c * 32;
      o.rect(x, 32, 26, 16, 4);
      o.line(x + 6, 40, x + 15 - c * 2, 40);
    }
    o.poly([
      [54, 79],
      [66, 70],
      [78, 73],
      [92, 61],
      [106, 66],
      [120, 56],
      [140, 60],
    ]);
  },
  // A grid of six product cards.
  shop(o) {
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const x = 16 + c * 45;
        const y = 9 + r * 44;
        o.rect(x, y, 38, 38, 6);
        o.dot(x + 19, y + 13, 5.5);
        o.line(x + 8, y + 24, x + 29, y + 24);
        o.line(x + 8, y + 30.5, x + 16, y + 30.5);
        o.dot(x + 28.5, y + 30.5, 2.3);
      }
    }
  },
  // Two page variants side by side; only B has a filled button.
  ab(o) {
    for (const [x, filled] of [
      [14, false],
      [86, true],
    ] as const) {
      o.rect(x, 16, 60, 72, 6);
      o.line(x, 27, x + 60, 27);
      o.line(x + 8, 21.5, x + 20, 21.5);
      o.line(x + 9, 37, x + 46, 37);
      o.line(x + 9, 45, x + 38, 45);
      o.line(x + 9, 53, x + 42, 53);
      if (filled) o.fill(x + 9, 64, 42, 13, 6.5);
      else o.rect(x + 9, 66, 26, 10, 5);
    }
  },
  // A video player with a play button, progress bar and a chat column.
  live(o) {
    o.rect(10, 10, 98, 60, 7);
    o.tri([53, 29], [53, 51], [71, 40]);
    o.line(18, 62, 100, 62);
    o.dot(58, 62, 2.8);
    o.line(12, 80, 64, 80);
    o.line(12, 89, 38, 89);
    const lengths = [22, 15, 26, 18];
    lengths.forEach((len, i) => {
      o.line(120, 14 + i * 11, 120 + len, 14 + i * 11);
    });
    o.rect(118, 60, 32, 10, 5);
  },
  // A messenger: contact list, bubbles, typing dots and an input.
  chat(o) {
    o.rect(10, 10, 140, 80, 7);
    o.line(46, 10, 46, 90);
    for (let i = 0; i < 4; i++) {
      const y = 24 + i * 15;
      if (i === 0) o.dot(20, y, 3.6);
      else o.circle(20, y, 3.6);
      o.line(30, y, i % 2 ? 37 : 40, y);
    }
    o.rect(56, 16, 46, 10, 5);
    o.rect(96, 31, 46, 10, 5);
    o.rect(56, 46, 34, 10, 5);
    o.dot(61, 64.5, 2);
    o.dot(70, 64.5, 2);
    o.dot(79, 64.5, 2);
    o.rect(56, 75, 68, 9, 4.5);
    o.dot(135, 79.5, 3.4);
  },
  // Two columns of nodes joined through a hub.
  match(o) {
    for (let i = 0; i < 4; i++) {
      const y = 18 + i * 21;
      if (i === 1) o.dot(22, y, 4.6);
      else o.circle(22, y, 4.6);
      if (i === 2) o.dot(138, y, 4.6);
      else o.circle(138, y, 4.6);
    }
    o.dot(80, 50, 5);
    o.circle(80, 50, 13);
    for (let j = 0; j < 4; j++) {
      const y = 18 + j * 21;
      o.bez(27, y, 48, y, 52, 50, 67, 50);
      o.bez(93, 50, 108, 50, 112, y, 133, y);
    }
  },
  // A window pairing a person on the left with one on the right.
  pair(o) {
    o.rect(10, 10, 140, 80, 7);
    o.line(10, 24, 150, 24);
    o.line(20, 17, 46, 17);
    o.dot(140, 17, 1.9);
    const left = [24, 18, 21];
    const right = [20, 24, 16];
    for (let i = 0; i < 3; i++) {
      const y = 38 + i * 18;
      if (i === 1) o.dot(24, y, 4.4);
      else o.circle(24, y, 4.4);
      o.line(34, y, 34 + (left[i] ?? 0), y);
      if (i === 0) o.dot(136, y, 4.4);
      else o.circle(136, y, 4.4);
      o.line(126 - (right[i] ?? 0), y, 126, y);
    }
    o.bez(58, 56, 80, 56, 80, 38, 101, 38);
  },
  // A form card with fields, a toggle and a submit button.
  form(o) {
    o.rect(30, 6, 100, 88, 7);
    o.circle(44, 18, 3.4);
    o.line(53, 18, 80, 18);
    o.rect(40, 27, 80, 11, 5);
    o.rect(40, 44, 80, 11, 5);
    o.rect(40, 61, 44, 11, 5);
    o.rect(96, 61, 24, 11, 5.5);
    o.dot(113.5, 66.5, 3.4);
    o.fill(40, 80, 30, 6, 3);
  },
  // A shield with a padlock between code brackets.
  secure(o) {
    o.poly([
      [56, 20],
      [80, 10],
      [104, 20],
    ]);
    o.bez(56, 20, 55, 58, 64, 78, 80, 90);
    o.bez(104, 20, 105, 58, 96, 78, 80, 90);
    o.arc(80, 46, 7.5, Math.PI, Math.PI * 2);
    o.line(72.5, 46, 72.5, 48);
    o.line(87.5, 46, 87.5, 48);
    o.fill(69, 48, 22, 17, 3.5);
    o.poly([
      [38, 36],
      [24, 50],
      [38, 64],
    ]);
    o.poly([
      [122, 36],
      [136, 50],
      [122, 64],
    ]);
  },
  // A person: head and shoulders.
  user(o) {
    o.dot(80, 33, 11.5);
    o.fill(57, 51, 46, 36, 18);
  },
  // A pointer cursor with a click burst at its tip.
  uiux(o) {
    o.poly([
      [66, 20],
      [66, 81.2],
      [80.4, 66.8],
      [91.2, 92],
      [102, 88.4],
      [91.2, 63.2],
      [109.2, 63.2],
      [66, 20],
    ]);
    o.line(57, 22, 48, 23.5);
    o.line(59, 13, 52.5, 6.5);
    o.line(67, 11, 68.5, 2.5);
  },
  // A floor plan with door swings and a dimension line, and a price tag tied to it.
  rails(o) {
    o.rect(12, 10, 84, 76, 2);
    o.line(24, 13.5, 46, 13.5);
    o.line(92.5, 62, 92.5, 78);
    o.line(56, 10, 56, 38);
    o.line(56, 52, 56, 86);
    o.line(56, 52, 80, 52);
    o.line(56, 38, 70, 38);
    o.arc(56, 38, 14, 0, Math.PI / 2);
    o.line(30, 86, 30, 71);
    o.arc(30, 86, 15, -Math.PI / 2, 0);
    o.line(12, 94, 96, 94);
    o.line(12, 90.5, 12, 97.5);
    o.line(96, 90.5, 96, 97.5);
    o.bez(96, 30, 104, 34, 110, 44, 119, 50);
    o.poly([
      [112, 50],
      [123, 36],
      [148, 36],
      [148, 64],
      [123, 64],
      [112, 50],
    ]);
    o.circle(122, 50, 2.8);
    o.line(131, 46, 142, 46);
    o.line(131, 54, 138, 54);
  },
  // "404", for the not-found page.
  notfound(o) {
    for (const x of [15, 107]) {
      o.poly([
        [x + 28, 15],
        [x, 62],
        [x + 38, 62],
      ]);
      o.line(x + 28, 15, x + 28, 85);
    }
    o.rect(61, 15, 36, 70, 18);
  },
};

const cache = new Map<ShapeKey, Float32Array>();

/** Interleaved x, y points of a shape, shrunk 2 % towards the centre so strokes keep off the edge. */
export function shapePoints(key: ShapeKey): Float32Array {
  const hit = cache.get(key);
  if (hit) return hit;
  const pen = new Pen();
  DRAW[key](pen);
  const cx = SHAPE_WIDTH / 2;
  const cy = SHAPE_HEIGHT / 2;
  const pts = Float32Array.from(
    pen.out,
    (v, i) => (i % 2 === 0 ? cx : cy) + (v - (i % 2 === 0 ? cx : cy)) * 0.98,
  );
  cache.set(key, pts);
  return pts;
}
