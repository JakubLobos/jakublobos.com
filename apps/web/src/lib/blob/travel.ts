// Where the travelling blob sits and which shape it shows, given the slots on screen.
// Desktop: it drifts between slots, or, between two locked slots (sticky stages), glides over in a
// timed move. Mobile: it leaves a slot off the right edge and slides in at the next one.
import { parseBlobShape, type BlobShape } from './shapes.ts';

export interface SlotRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TravelSlot<K> {
  key: K;
  rect: SlotRect;
  /** The slot's `data-active` shape. */
  active: string | null;
  /** `data-lock`: glide to and from it instead of drifting. */
  lock: boolean;
  /** For `data-anchor="top"`: the parent's top padding, where the slot counts as centred. */
  anchorTop: number | null;
}

export interface TravelInput<K> {
  /** Slots in document order. */
  slots: readonly TravelSlot<K>[];
  viewportWidth: number;
  viewportHeight: number;
  /** Seconds. */
  now: number;
  mobile: boolean;
  reducedMotion: boolean;
}

export interface TravelFrame {
  x: number;
  y: number;
  /** Slot width; the canvas scales from its base width to it. */
  width: number;
  rotate: number;
  opacity: number;
  /** False once the blob is out of sight: the loop may stop until the next scroll. */
  alive: boolean;
  /** A timed move is under way, so frames are needed without scrolling. */
  moving: boolean;
  /** The shape to morph to, or null to keep the current one. */
  want: BlobShape | null;
}

type Phase = 'out' | 'enter' | 'in';

export interface TravelState<K> {
  // Mobile
  current: K | null;
  phase: Phase;
  phaseStart: number;
  // Desktop
  locked: K | null;
  from: { x: number; y: number; width: number } | null;
  glideStart: number;
  last: { x: number; y: number; width: number } | null;
  opacity: number;
}

export function createTravelState<K>(): TravelState<K> {
  return {
    current: null,
    phase: 'enter',
    phaseStart: 0,
    locked: null,
    from: null,
    glideStart: 0,
    last: null,
    opacity: 0,
  };
}

const OUT_S = 0.42;
const ENTER_S = 0.62;
const GLIDE_S = 0.8;

interface Placed<K> {
  slot: TravelSlot<K>;
  /** Distance from where the slot counts as centred. */
  d: number;
}

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const shapeOf = (slot: TravelSlot<unknown>): BlobShape => parseBlobShape(slot.active) ?? 'blob';
const centre = (r: SlotRect): number => r.top + r.height / 2;

function distance(slot: TravelSlot<unknown>, vh: number): number {
  const { rect, anchorTop } = slot;
  if (anchorTop === null) return Math.abs(centre(rect) - vh / 2);
  // Past its anchor the slot is leaving: count that distance more, so the next slot wins sooner.
  return rect.top < anchorTop - 2 ? (anchorTop - rect.top) * 2.6 : Math.abs(rect.top - anchorTop);
}

const hidden = (x = 0, y = 0, width = 0): TravelFrame => ({
  x,
  y,
  width,
  rotate: 0,
  opacity: 0,
  alive: false,
  moving: false,
  want: null,
});

export function travelFrame<K>(state: TravelState<K>, input: TravelInput<K>): TravelFrame {
  const vh = input.viewportHeight;
  const placed: Placed<K>[] = input.slots
    .filter((s) => s.rect.width > 0)
    .map((slot) => ({ slot, d: distance(slot, vh) }));
  const lastSlot = placed.at(-1);
  if (!lastSlot) {
    state.opacity = 0;
    return hidden();
  }
  return input.mobile
    ? mobileFrame(state, input, placed, lastSlot.slot)
    : desktopFrame(state, input, placed, lastSlot.slot);
}

function mobileFrame<K>(
  state: TravelState<K>,
  input: TravelInput<K>,
  placed: Placed<K>[],
  lastSlot: TravelSlot<K>,
): TravelFrame {
  const { now, viewportWidth: vw, viewportHeight: vh } = input;
  const nearest = placed.reduce((a, b) => (b.d < a.d ? b : a));
  let slot = input.slots.find((s) => s.key === state.current);
  if (!slot) {
    slot = nearest.slot;
    state.current = slot.key;
    state.phase = input.reducedMotion ? 'in' : 'enter';
    state.phaseStart = now;
  }
  if (input.reducedMotion) {
    // No flight: it simply appears at the nearest slot.
    slot = nearest.slot;
    state.current = slot.key;
    state.phase = 'in';
  }
  if (state.phase !== 'out' && nearest.slot !== slot) {
    state.phase = 'out';
    state.phaseStart = now;
  }
  if (state.phase === 'out' && nearest.slot === slot) {
    // Turning back halfway: re-enter from where it got to.
    const progress = Math.min(1, (now - state.phaseStart) / OUT_S);
    state.phase = 'enter';
    state.phaseStart = now - (1 - progress) * ENTER_S;
  }
  if (state.phase === 'out' && now - state.phaseStart >= OUT_S) {
    slot = nearest.slot;
    state.current = slot.key;
    state.phase = 'enter';
    state.phaseStart = now;
  }
  if (state.phase === 'enter' && now - state.phaseStart >= ENTER_S) state.phase = 'in';

  const q = slot.rect;
  const maxOffset = vw - q.left + 30;
  let offset = 0;
  if (state.phase === 'out') {
    const p = Math.min(1, (now - state.phaseStart) / OUT_S);
    offset = p * p * p * maxOffset;
  } else if (state.phase === 'enter') {
    const p = Math.min(1, (now - state.phaseStart) / ENTER_S);
    offset = (1 - (1 - (1 - p) ** 3)) * maxOffset;
  }
  const visible = q.top + q.height > -40 && q.top < vh + 40;
  const busy = state.phase !== 'in';
  state.opacity = visible || busy ? 1 : 0;
  const frame: TravelFrame = {
    x: q.left + offset,
    y: q.top,
    width: q.width,
    rotate: (offset / maxOffset) * 16,
    opacity: visible ? 1 : 0,
    alive: visible || busy,
    moving: busy,
    want: null,
  };
  if (!frame.alive) return frame;
  const settled = state.phase === 'in' || (state.phase === 'enter' && now - state.phaseStart > 0.3);
  const parked = slot === lastSlot && centre(q) < vh / 2;
  const near = Math.abs(centre(q) - vh / 2) < vh * 0.34;
  frame.want = settled && (near || parked || input.reducedMotion) ? shapeOf(slot) : 'blob';
  return frame;
}

function desktopFrame<K>(
  state: TravelState<K>,
  input: TravelInput<K>,
  placed: Placed<K>[],
  lastSlot: TravelSlot<K>,
): TravelFrame {
  const { now, viewportHeight: vh } = input;
  const sorted = [...placed].sort((a, b) => a.d - b.d);
  const a0 = sorted[0];
  const b0 = sorted[1] ?? a0;
  if (!a0 || !b0) return hidden();
  const isParked = (p: Placed<K>): boolean => p.slot === lastSlot && centre(p.slot.rect) < vh / 2;
  const onScreen = (r: SlotRect): boolean => r.top + r.height > -20 && r.top < vh + 20;

  if (!(a0.slot.lock && b0.slot.lock)) {
    // Around unlocked slots the blob drifts with the scroll, weighted towards the nearer one.
    state.locked = a0.slot.key;
    state.from = null;
    if (isParked(a0)) {
      const r = a0.slot.rect;
      state.last = { x: r.left, y: r.top, width: r.width };
      const on = onScreen(r);
      state.opacity = on ? 1 : 0;
      return {
        ...hidden(r.left, r.top, r.width),
        opacity: state.opacity,
        alive: on,
        want: on ? shapeOf(a0.slot) : null,
      };
    }
    const sum = a0.d + b0.d;
    // Reduced motion: no drift, it sits on the nearest slot.
    let wa = sum > 0 && !input.reducedMotion ? b0.d / sum : 1;
    wa = wa * wa * (3 - 2 * wa);
    const wb = 1 - wa;
    const ra = a0.slot.rect;
    const rb = b0.slot.rect;
    const x = ra.left * wa + rb.left * wb;
    const y = ra.top * wa + rb.top * wb;
    const width = ra.width * wa + rb.width * wb;
    state.last = { x, y, width };
    const opacity = clamp01(1 - (a0.d - vh * 0.5) / (vh * 0.3));
    state.opacity = opacity;
    if (opacity <= 0) return hidden(x, y, width);
    return {
      ...hidden(x, y, width),
      opacity,
      alive: true,
      want: input.reducedMotion || a0.d < vh * 0.14 ? shapeOf(a0.slot) : 'blob',
    };
  }

  let cur = sorted.find((p) => p.slot.key === state.locked);
  if (!cur) {
    cur = a0;
    state.locked = a0.slot.key;
    state.from = null;
  } else if (a0.slot !== cur.slot && a0.d < cur.d - vh * 0.08) {
    state.from = state.last && state.opacity > 0 && !input.reducedMotion ? { ...state.last } : null;
    state.glideStart = now;
    state.locked = a0.slot.key;
    cur = a0;
  }
  const r = cur.slot.rect;
  let x = r.left;
  let y = r.top;
  let width = r.width;
  let moving = false;
  if (state.from) {
    const p = Math.min(1, (now - state.glideStart) / GLIDE_S);
    const e = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
    x = state.from.x + (x - state.from.x) * e;
    y = state.from.y + (y - state.from.y) * e;
    width = state.from.width + (width - state.from.width) * e;
    moving = p < 1;
    if (!moving) state.from = null;
  }
  state.last = { x, y, width };
  const parked = isParked(cur);
  const opacity = moving
    ? 1
    : parked
      ? onScreen(r)
        ? 1
        : 0
      : clamp01(1 - (cur.d - vh * 0.5) / (vh * 0.3));
  state.opacity = opacity;
  if (opacity <= 0) return hidden(x, y, width);
  let want: BlobShape = 'blob';
  if (!moving && (parked || cur.d < vh * 0.3 || input.reducedMotion)) want = shapeOf(cur.slot);
  return { ...hidden(x, y, width), opacity, alive: true, moving, want };
}
