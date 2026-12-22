// Edge glow model: scroll speed becomes a glow at the edge the page moves towards. Pure; the DOM
// side is scripts/motion/edge-glow.ts. Rates are per 60 fps frame and rescaled by dt.

/** Scroll speed (px/s) that drives the glow to full strength. */
const FULL_SPEED = 4200;
/** Per-frame easing towards the target: quick to rise, slow to fade. */
const RISE = 0.35;
const FALL = 0.08;
/** Per-frame decay of the push from wheel or touch at the top or bottom of the page. */
const PUSH_DECAY = 0.86;
const PUSH_MAX = 0.9;
const REST = 0.004;

export interface GlowState {
  /** Signed strength: negative glows at the top (scrolling up), positive at the bottom. */
  level: number;
  /** Overscroll intent at the page ends, where no scroll event moves anything. */
  push: number;
}

export interface GlowFrame {
  state: GlowState;
  /** Whether the glow still moves and needs another frame. */
  active: boolean;
}

export interface EdgeLook {
  opacity: number;
  scaleY: number;
}

export const restingGlow = (): GlowState => ({ level: 0, push: 0 });

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** `velocity` in px/s (positive = down), `dt` in seconds. */
export function stepGlow(state: GlowState, velocity: number, dt: number): GlowFrame {
  const frames = dt * 60;
  const push = Math.abs(state.push) < REST ? 0 : state.push * PUSH_DECAY ** frames;
  const target = clamp(velocity / FULL_SPEED + push, -1, 1);
  const rate = Math.abs(target) > Math.abs(state.level) ? RISE : FALL;
  const level = state.level + (target - state.level) * (1 - (1 - rate) ** frames);
  const active = Math.abs(level) > REST || Math.abs(target) > REST || push !== 0;
  return { state: { level: active ? level : 0, push }, active };
}

/** Adds overscroll intent (a wheel or swipe delta in px, positive = down). */
export function pushGlow(state: GlowState, delta: number): GlowState {
  return { ...state, push: clamp(state.push + delta / 900, -PUSH_MAX, PUSH_MAX) };
}

export function edgeLook(level: number, edge: 'top' | 'bottom'): EdgeLook {
  const strength = Math.max(0, edge === 'top' ? -level : level);
  return { opacity: strength * 0.5, scaleY: 0.55 + strength * 0.4 };
}
