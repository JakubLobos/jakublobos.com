// The particle blob: N particles on damped springs pulled towards target points (a shape, or a
// slowly undulating disc). Units match shapes.ts: a 160 × 100 box with the centre at 80, 50.
import { createRng, type Rng } from '../motion/rng.ts';
import { shapePoints, type BlobShape } from './shapes.ts';

export const PARTICLES = 1900;
const CX = 80;
const CY = 50;
const RADIUS = 30;
const STIFFNESS = 180;
const DAMPING = 19;
/** Longer frames run in slow motion instead of letting the springs overshoot. */
export const MAX_STEP = 1 / 30;
/** Below this energy only the idle drift is left (it alone stays near 0.07). */
export const SETTLED_ENERGY = 0.25;
const POINTER_RADIUS = 14;
const POINTER_PUSH = 2600;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
/** Sort key along a diagonal, so particles morph in a sweep from the top left. */
const SWEEP_X = 0.55;

export class BlobPhysics {
  readonly count: number;
  /** Interleaved x, y; uploaded to the GPU as is. */
  readonly pos: Float32Array;
  readonly vel: Float32Array;
  readonly target: Float32Array;
  /** Seconds each particle waits before it starts moving to a new target. */
  readonly delay: Float32Array;
  shape: BlobShape | null = null;
  time = 0;
  private formed = false;
  private pointerX = 0;
  private pointerY = 0;
  private pointer = false;
  private readonly rng: Rng;

  constructor(seed = 1, count = PARTICLES) {
    this.count = count;
    this.rng = createRng(seed);
    this.pos = new Float32Array(count * 2);
    this.vel = new Float32Array(count * 2);
    this.target = new Float32Array(count * 2);
    this.delay = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = RADIUS * Math.sqrt((i + 0.5) / count);
      const a = i * GOLDEN_ANGLE;
      this.pos[i * 2] = CX + Math.cos(a) * r;
      this.pos[i * 2 + 1] = CY + Math.sin(a) * r;
    }
    this.discTargets(false);
  }

  /** Morphs to a shape; `instant` skips the staggered start (reduced motion). */
  setShape(shape: BlobShape, instant = false): void {
    if (shape === this.shape) return;
    this.shape = shape;
    this.formed = shape !== 'blob';
    if (shape === 'blob') this.discTargets(!instant);
    else this.assignTargets(shapePoints(shape), instant);
  }

  /** Pointer in shape units, or null when it is away; particles near it are pushed aside. */
  setPointer(x: number | null, y = 0): void {
    this.pointer = x !== null;
    this.pointerX = x ?? 0;
    this.pointerY = y;
  }

  get hasPointer(): boolean {
    return this.pointer;
  }

  /**
   * Advances the simulation and returns its energy: the mean squared speed, or 1 while the
   * disc undulates or particles wait to start. A resting pointer lets the particles settle.
   * `still` (reduced motion) puts every particle on its target without animating.
   */
  step(dt: number, still = false): number {
    const h = Math.min(MAX_STEP, Math.max(0, dt));
    if (!still) this.time += h;
    const t = this.time;
    const { pos, vel, target, delay, count } = this;
    const disc = !this.formed;
    let energy = 0;
    for (let i = 0; i < count; i++) {
      const ix = i * 2;
      const iy = ix + 1;
      const wait = delay[i] ?? 0;
      if (wait > 0) {
        delay[i] = wait - h;
        energy += 1;
        vel[ix] = (vel[ix] ?? 0) * 0.9;
        vel[iy] = (vel[iy] ?? 0) * 0.9;
        continue;
      }
      let tx = target[ix] ?? CX;
      let ty = target[iy] ?? CY;
      if (disc) {
        const dx = tx - CX;
        const dy = ty - CY;
        const a = Math.atan2(dy, dx);
        const s = 1 + 0.09 * Math.sin(3 * a + t * 1.3) + 0.05 * Math.sin(5 * a - t * 0.9 + 1.7);
        tx = CX + dx * s;
        ty = CY + dy * s;
      } else if (!still) {
        // A slow drift keeps a formed shape alive.
        tx += Math.sin(t * 0.8 + tx * 0.08) * 0.35;
        ty += Math.cos(t * 0.7 + ty * 0.08 + 1.3) * 0.35;
      }
      if (still) {
        pos[ix] = tx;
        pos[iy] = ty;
        vel[ix] = 0;
        vel[iy] = 0;
        continue;
      }
      const x = pos[ix] ?? 0;
      const y = pos[iy] ?? 0;
      let vx = vel[ix] ?? 0;
      let vy = vel[iy] ?? 0;
      let ax = (tx - x) * STIFFNESS - vx * DAMPING;
      let ay = (ty - y) * STIFFNESS - vy * DAMPING;
      if (this.pointer) {
        const px = x - this.pointerX;
        const py = y - this.pointerY;
        const d2 = px * px + py * py;
        if (d2 < POINTER_RADIUS * POINTER_RADIUS) {
          const d = Math.sqrt(d2) + 0.001;
          const f = (1 - d / POINTER_RADIUS) ** 2 * POINTER_PUSH;
          ax += (px / d) * f;
          ay += (py / d) * f;
        }
      }
      vx += ax * h;
      vy += ay * h;
      vel[ix] = vx;
      vel[iy] = vy;
      pos[ix] = x + vx * h;
      pos[iy] = y + vy * h;
      energy += vx * vx + vy * vy;
    }
    if (still) return 0;
    return disc ? 1 : energy / count;
  }

  private discTargets(stagger: boolean): void {
    for (let i = 0; i < this.count; i++) {
      const r = RADIUS * Math.sqrt((i + 0.5) / this.count);
      const a = i * GOLDEN_ANGLE;
      this.target[i * 2] = CX + Math.cos(a) * r;
      this.target[i * 2 + 1] = CY + Math.sin(a) * r * 0.92;
      this.delay[i] = stagger ? this.rng() * 0.08 : 0;
    }
  }

  /**
   * Pairs particles with shape points by rank along the same diagonal, so each travels a short,
   * non-crossing path; points are resampled evenly when the shape has more or fewer than N.
   */
  private assignTargets(points: Float32Array, instant: boolean): void {
    const n = this.count;
    const m = points.length / 2;
    const { pos } = this;
    const order = Array.from({ length: n }, (_, i) => i);
    const key = (i: number): number => (pos[i * 2] ?? 0) * SWEEP_X + (pos[i * 2 + 1] ?? 0);
    const keys = Float64Array.from(order, key);
    order.sort((a, b) => (keys[a] ?? 0) - (keys[b] ?? 0));
    const picks = Array.from({ length: n }, (_, i) => Math.floor((i * m) / n));
    const pickKey = (p: number): number =>
      (points[p * 2] ?? 0) * SWEEP_X + (points[p * 2 + 1] ?? 0);
    picks.sort((a, b) => pickKey(a) - pickKey(b));
    for (let i = 0; i < n; i++) {
      const p = order[i] ?? 0;
      const q = picks[i] ?? 0;
      this.target[p * 2] = points[q * 2] ?? CX;
      this.target[p * 2 + 1] = points[q * 2 + 1] ?? CY;
      this.delay[p] = instant ? 0 : (i / n) * 0.12 + this.rng() * 0.04;
    }
  }
}
