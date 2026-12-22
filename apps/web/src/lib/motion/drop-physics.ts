// The drop button's jelly: a pill outline whose points spring along their normals, pushed in
// under the press point (the prototype's "balloon" press). Pure maths; scripts/motion/drops.ts draws it.
// Coordinates are pixels relative to the button's centre unless a function says otherwise.

export const OUTLINE_POINTS = 56;
/** Room around the button for the shadow and bulge; must match `--drop-live-bleed`. */
export const DROP_BLEED = 30;
/** Longer frames are slowed down rather than integrated in one jump. */
export const MAX_STEP = 0.033;
/** A tap or key press shows at least this much squash, in seconds. */
const MIN_PRESS = 0.15;

export interface Spring {
  x: number;
  v: number;
  t: number;
  k: number;
  c: number;
}

const spring = (k: number, c: number): Spring => ({ x: 0, v: 0, t: 0, k, c });

/** Wrapping read of an outline array. */
const at = (a: Float32Array, i: number): number => a[(i + OUTLINE_POINTS) % OUTLINE_POINTS] ?? 0;

/** Semi-implicit Euler in 2 ms substeps, so any dt stays stable. */
export function stepSpring(s: Spring, dt: number): void {
  const n = Math.max(1, Math.ceil(dt / 0.002));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    s.v += (-s.k * (s.x - s.t) - s.c * s.v) * h;
    s.x += s.v * h;
  }
}

export interface PillOutline {
  w: number;
  h: number;
  /** Rest positions and outward normals of the outline points. */
  bx: Float32Array;
  by: Float32Array;
  nx: Float32Array;
  ny: Float32Array;
}

/** Points spread evenly along the perimeter of a w x h pill, clockwise from the top edge. */
export function pillOutline(w: number, h: number): PillOutline {
  const n = OUTLINE_POINTS;
  const r = h / 2;
  const flat = Math.max(0, w - h);
  const perimeter = 2 * flat + 2 * Math.PI * r;
  const out: PillOutline = {
    w,
    h,
    bx: new Float32Array(n),
    by: new Float32Array(n),
    nx: new Float32Array(n),
    ny: new Float32Array(n),
  };
  for (let i = 0; i < n; i++) {
    const s = ((i + 0.5) / n) * perimeter;
    let x: number, y: number, nx: number, ny: number;
    if (s < flat) {
      [x, y, nx, ny] = [-flat / 2 + s, -r, 0, -1];
    } else if (s < flat + Math.PI * r) {
      const a = -Math.PI / 2 + (s - flat) / r;
      [nx, ny] = [Math.cos(a), Math.sin(a)];
      [x, y] = [flat / 2 + r * nx, r * ny];
    } else if (s < 2 * flat + Math.PI * r) {
      [x, y, nx, ny] = [flat / 2 - (s - flat - Math.PI * r), r, 0, 1];
    } else {
      const a = Math.PI / 2 + (s - 2 * flat - Math.PI * r) / r;
      [nx, ny] = [Math.cos(a), Math.sin(a)];
      [x, y] = [-flat / 2 + r * nx, r * ny];
    }
    out.bx[i] = x;
    out.by[i] = y;
    out.nx[i] = nx;
    out.ny[i] = ny;
  }
  return out;
}

export interface DropState {
  /** 1 while hovered; drives the glow and the highlight's drift. */
  hover: Spring;
  /** The point the dent and glow sit at, trailing the pointer. */
  focusX: Spring;
  focusY: Spring;
  /** 1 pressed; the release overshoots below 0, which is the bulge. */
  press: Spring;
  /** Release flash of the specular spot, 1 to 0. */
  flash: number;
  /** Seconds the press still holds after a quick tap. */
  hold: number;
  pointerX: number;
  pointerY: number;
  inside: boolean;
  down: boolean;
  /** Pressed at the centre and kept there while the button is busy; unlike `down`, it settles. */
  held: boolean;
  /** Outline offsets along the normals, their velocities and targets. */
  u: Float32Array;
  v: Float32Array;
  target: Float32Array;
}

export function createDropState(): DropState {
  const n = OUTLINE_POINTS;
  return {
    hover: spring(110, 20),
    focusX: spring(300, 34),
    focusY: spring(300, 34),
    press: spring(460, 20),
    flash: 0,
    hold: 0,
    pointerX: 0,
    pointerY: 0,
    inside: false,
    down: false,
    held: false,
    u: new Float32Array(n),
    v: new Float32Array(n),
    target: new Float32Array(n),
  };
}

const jump = (s: Spring, x: number): void => {
  s.x = s.t = x;
  s.v = 0;
};

export function pointerEnter(s: DropState, x: number, y: number): void {
  s.inside = true;
  s.hover.t = 1;
  s.pointerX = x;
  s.pointerY = y;
  jump(s.focusX, x);
  jump(s.focusY, y);
}

export function pointerMove(s: DropState, x: number, y: number): void {
  s.pointerX = x;
  s.pointerY = y;
}

export function pointerLeave(s: DropState): void {
  s.inside = false;
  s.hover.t = 0;
}

export function pressStart(s: DropState, x: number, y: number): void {
  s.pointerX = x;
  s.pointerY = y;
  s.focusX.x = x;
  s.focusY.x = y;
  s.focusX.v = s.focusY.v = 0;
  s.down = true;
  s.hold = MIN_PRESS;
}

export function pressEnd(s: DropState): void {
  if (!s.down) return;
  s.down = false;
  s.flash = 1;
}

/** Sinks the drop into its pressed pose at the centre and keeps it there (a busy button). */
export function holdPress(s: DropState): void {
  s.held = true;
  s.inside = s.down = false;
  s.hover.t = s.focusX.t = s.focusY.t = 0;
  s.press.t = 1;
  s.pointerX = s.pointerY = 0;
}

/** Lets a held drop go: it springs back with the usual release bulge. */
export function releasePress(s: DropState): void {
  if (!s.held) return;
  s.held = false;
  s.flash = 1;
}

/** Puts every spring and the outline at rest at its current target. */
export function settle(s: DropState): void {
  for (const sp of [s.hover, s.focusX, s.focusY, s.press]) jump(sp, sp.t);
  s.flash = 0;
  s.hold = 0;
  // A held dent rests where the membrane's pull on its neighbours balances, not on the targets.
  if (!s.held) s.u.set(s.target);
  s.v.fill(0);
}

/** Back to the untouched look, e.g. when the button turns busy or scrolls away. */
export function resetDrop(s: DropState): void {
  s.inside = s.down = s.held = false;
  s.hover.t = s.press.t = 0;
  s.target.fill(0);
  settle(s);
}

/** The press value the look uses: the overshoot is clamped so the bulge stays subtle. */
export const pressDepth = (s: DropState): number => Math.max(-0.35, s.press.x);

export function stepDrop(s: DropState, o: PillOutline, rawDt: number): void {
  const dt = Math.min(MAX_STEP, Math.max(0, rawDt));
  stepSpring(s.hover, dt);

  // The focus snaps after the finger while pressed and drifts lazily while hovering.
  const [k, c] = s.down || s.held ? [1800, 82] : [300, 34];
  for (const [f, p] of [
    [s.focusX, s.pointerX],
    [s.focusY, s.pointerY],
  ] as const) {
    f.k = k;
    f.c = c;
    f.t = p;
    stepSpring(f, dt);
  }

  const pressed = s.down || s.held || s.hold > 0;
  s.hold = Math.max(0, s.hold - dt);
  // Firm going in, loose coming out: the loose spring overshoots into the bulge.
  [s.press.t, s.press.k, s.press.c] = pressed ? [1, 1500, 58] : [0, 460, 20];
  stepSpring(s.press, dt);

  const depth = pressDepth(s);
  const sigma = 16 + 8 * Math.abs(depth);
  const n = OUTLINE_POINTS;
  for (let i = 0; i < n; i++) {
    const dx = at(o.bx, i) - s.focusX.x;
    const dy = at(o.by, i) - s.focusY.x;
    s.target[i] = -depth * 1.4 * Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
  }

  // Each point springs to its target and pulls on its neighbours (a discrete membrane).
  const subs = Math.max(2, Math.ceil(dt / 0.0085));
  const h = dt / subs;
  const { u, v, target } = s;
  for (let sub = 0; sub < subs; sub++) {
    for (let i = 0; i < n; i++) {
      const ui = at(u, i);
      const lap = at(u, i - 1) + at(u, i + 1) - 2 * ui;
      v[i] = at(v, i) + (-260 * (ui - at(target, i)) - 23 * at(v, i) + 900 * lap) * h;
    }
    for (let i = 0; i < n; i++) u[i] = at(u, i) + at(v, i) * h;
  }

  s.flash = Math.max(0, s.flash - dt / 0.45);
}

const near = (sp: Spring, dx: number, dv: number): boolean =>
  Math.abs(sp.x - sp.t) <= dx && Math.abs(sp.v) <= dv;

/** True once nothing would visibly move; a resting hover counts as settled. */
export function isSettled(s: DropState): boolean {
  if (s.down || s.hold > 0 || s.flash > 0) return false;
  if (!near(s.press, 0.003, 0.01) || !near(s.hover, 0.002, 0.01)) return false;
  if (!near(s.focusX, 0.05, 0.5) || !near(s.focusY, 0.05, 0.5)) return false;
  for (let i = 0; i < OUTLINE_POINTS; i++) {
    if (Math.abs(at(s.v, i)) > 0.03) return false;
    if (!s.held && Math.abs(at(s.u, i) - at(s.target, i)) > 0.03) return false;
  }
  return true;
}

/** Closed Catmull-Rom path through the outline, in SVG units (the bleed is added). */
export function outlinePath(s: DropState, o: PillOutline): string {
  const n = OUTLINE_POINTS;
  const cx = o.w / 2 + DROP_BLEED;
  const cy = o.h / 2 + DROP_BLEED;
  const X = new Float32Array(n);
  const Y = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const m = at(s.u, i);
    X[i] = cx + at(o.bx, i) + at(o.nx, i) * m;
    Y[i] = cy + at(o.by, i) + at(o.ny, i) * m;
  }
  const f = (value: number): string => value.toFixed(2);
  let d = `M${f(at(X, 0))} ${f(at(Y, 0))}`;
  for (let i = 0; i < n; i++) {
    const [x0, x1, x2, x3] = [at(X, i - 1), at(X, i), at(X, i + 1), at(X, i + 2)];
    const [y0, y1, y2, y3] = [at(Y, i - 1), at(Y, i), at(Y, i + 1), at(Y, i + 2)];
    d += `C${f(x1 + (x2 - x0) / 6)} ${f(y1 + (y2 - y0) / 6)} ${f(x2 - (x3 - x1) / 6)} ${f(y2 - (y3 - y1) / 6)} ${f(x2)} ${f(y2)}`;
  }
  return `${d}Z`;
}

export interface Ellipse {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  opacity: number;
}

/** Everything the drawing needs for one frame, in SVG units. */
export interface DropLook {
  glow: Ellipse;
  highlight: Ellipse;
  /** The small specular spot, drawn rotated by -14 degrees about its centre. */
  spec: Ellipse;
  caustic: Ellipse;
  /** The lit hollow under the finger. */
  dent: Ellipse;
  /** Lighting filter height: negative is a hollow, positive the bulge. */
  dentRelief: number;
  /** The highlight is cut away under the finger by this radius. */
  holeRadius: number;
  /** Vertical offsets in px. */
  lift: number;
  shadowY: number;
  shadowOpacity: number;
  nearShadowY: number;
  nearShadowOpacity: number;
  darken: number;
  insetY: number;
  insetOpacity: number;
  lowerEdge: number;
  innerEdge: number;
  labelY: number;
  labelScale: number;
}

export function dropLook(s: DropState, o: PillOutline, blue: boolean): DropLook {
  const { w, h } = o;
  const p = DROP_BLEED;
  const hover = Math.max(-0.5, s.hover.x);
  const lit = Math.max(0, hover);
  const swell = Math.max(0, hover * 0.2);
  const depth = pressDepth(s);
  const dent = Math.max(0, depth);
  const deep = Math.min(1, dent);
  const fx = s.inside || s.down ? s.focusX.x : 0;
  const fy = s.inside || s.down ? s.focusY.x : 0;
  const shx = -fx * 0.12 * lit - swell * fx * 0.04;
  const shy = -fy * 0.08 * lit;
  const dentR = 10 + 15 * Math.max(dent, Math.abs(depth) * 0.9);

  return {
    glow: {
      cx: p + w / 2 + fx,
      cy: p + h / 2 + fy * 0.6 - h * 0.08,
      rx: w * 0.34,
      ry: h * 0.75,
      opacity: (lit * (blue ? 0.3 : 0.45) + swell * 0.1) * (1 - deep),
    },
    highlight: {
      cx: p + w * 0.36 + shx,
      cy: p + h * 0.2 + shy,
      rx: w * 0.3 * (1 + swell * 0.12),
      ry: h * 0.2 * (1 - swell * 0.35),
      opacity: 0.8 - dent * 0.3 - Math.min(0, depth) * 0.5,
    },
    spec: {
      cx: p + h * 0.62 + shx * 1.2,
      cy: p + h * 0.24 + shy,
      rx: 5.5 * (1 + swell * 0.2 + s.flash * 0.25),
      ry: 2.4 * (1 - swell * 0.3),
      opacity: 1 - dent * 0.45,
    },
    caustic: {
      cx: p + w / 2 + fx * 0.18 * lit,
      cy: p + h * 0.86,
      rx: w * 0.42 * (1 + swell * 0.15),
      ry: h * 0.36,
      opacity: 1,
    },
    dent: {
      cx: p + w / 2 + s.focusX.x,
      cy: p + h / 2 + s.focusY.x,
      rx: dentR * 1.12,
      ry: dentR,
      opacity: Math.min(1, Math.abs(depth) * 1.6) * (blue ? 0.75 : 0.45),
    },
    dentRelief: depth >= 0 ? -1.5 - 5.5 * depth : -9 * depth,
    holeRadius: dent * dentR * 0.8,
    lift: depth * 2.5,
    shadowY: 4.5 - depth * 4,
    shadowOpacity: Math.max(0.1, 1 - depth * 0.88),
    nearShadowY: 2 - depth * 1.6,
    nearShadowOpacity: Math.max(0.3, 1 - depth * 0.5),
    darken: deep,
    insetY: 1 + 3.5 * dent,
    insetOpacity: Math.min(1, dent * 1.1),
    lowerEdge: deep * 0.85,
    innerEdge: 1 - deep * 0.9,
    labelY: dent * 0.8,
    labelScale: 1 - dent * 0.015,
  };
}
