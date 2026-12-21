// The blob engine's DOM side, loaded lazily by blob-loader.ts.
// - Static blobs: `canvas[data-blob]` with a `data-active` shape, morphing when scrolled into view.
// - The travelling blob: one fixed canvas that follows the `[data-slot]` elements (lib/blob/travel.ts).
// Each blob runs on the shared frame loop only while it is on screen and still moving.
import { breakpoints, matches } from '../../lib/breakpoints.ts';
import { BlobPhysics, SETTLED_ENERGY } from '../../lib/blob/physics.ts';
import {
  FrameBudget,
  initialTier,
  QUALITY_TIERS,
  qualityFor,
  type BlobQuality,
} from '../../lib/blob/quality.ts';
import {
  parseBlobShape,
  SHAPE_HEIGHT,
  SHAPE_WIDTH,
  type BlobShape,
} from '../../lib/blob/shapes.ts';
import {
  createTravelState,
  travelFrame,
  type TravelFrame,
  type TravelSlot,
} from '../../lib/blob/travel.ts';
import { parseCssColor, type Rgba } from '../../lib/motion/css-color.ts';
import { BlobRenderer, type BlobColors } from './blob-renderer.ts';
import { subscribe } from './frame-loop.ts';

const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
/** A formed shape that stays calm this long stops drawing until something changes. */
const SETTLE_S = 0.5;
const ASPECT = SHAPE_HEIGHT / SHAPE_WIDTH;

const COLOR_TOKENS = {
  fill: ['--blob-fill', [252 / 255, 253 / 255, 1, 1]],
  shade: ['--blob-shade', [188 / 255, 203 / 255, 231 / 255, 1]],
  lit: ['--blob-lit', [1, 1, 1, 1]],
  rim: ['--blob-rim', [0, 0, 0, 0]],
  shadow: ['--blob-shadow', [31 / 255, 52 / 255, 110 / 255, 0.34]],
} as const satisfies Record<keyof BlobColors, readonly [string, Rgba]>;

/**
 * Custom properties hold the unresolved light-dark() pair, so each token is resolved through
 * `color` on the canvas itself, where its color-scheme applies. Runs on theme changes only.
 */
function readColors(canvas: HTMLCanvasElement): BlobColors {
  const style = getComputedStyle(canvas);
  const read = ([token, fallback]: readonly [string, Rgba]): Rgba => {
    canvas.style.setProperty('color', `var(${token})`);
    return parseCssColor(style.color) ?? fallback;
  };
  const colors: BlobColors = {
    fill: read(COLOR_TOKENS.fill),
    shade: read(COLOR_TOKENS.shade),
    lit: read(COLOR_TOKENS.lit),
    rim: read(COLOR_TOKENS.rim),
    shadow: read(COLOR_TOKENS.shadow),
  };
  canvas.style.removeProperty('color');
  return colors;
}

function deviceMemory(): number | undefined {
  const memory: unknown = Reflect.get(navigator, 'deviceMemory');
  return typeof memory === 'number' ? memory : undefined;
}

const engine = {
  tier: initialTier({
    cores: navigator.hardwareConcurrency,
    memory: deviceMemory(),
  }),
  budget: new FrameBudget(),
  views: [] as BlobView[],
  get quality(): BlobQuality {
    return qualityFor(this.tier);
  },
  /** Steps quality down when a device keeps missing frames while a blob animates. */
  record(dt: number): void {
    if (!this.budget.record(dt * 1000) || this.tier >= QUALITY_TIERS.length - 1) return;
    this.tier += 1;
    for (const view of this.views) view.setQuality(this.quality);
  },
};

abstract class BlobView {
  readonly canvas: HTMLCanvasElement;
  readonly physics: BlobPhysics;
  readonly renderer: BlobRenderer;
  /** Elements whose placeholder hides while this blob is drawn. */
  protected abstract readonly hosts: readonly HTMLElement[];
  private off: (() => void) | null = null;
  private calm = 0;
  private dirty = true;

  constructor(canvas: HTMLCanvasElement, seed: number) {
    this.canvas = canvas;
    this.physics = new BlobPhysics(seed);
    this.renderer = new BlobRenderer(canvas, this.physics.count, engine.quality, {
      lost: () => {
        this.sleep();
        this.setLive(false);
      },
      restored: () => {
        this.recolor();
        this.setLive(true);
      },
    });
  }

  /** Where the blob is and what it wants this frame; may write the canvas transform. */
  protected abstract frame(dt: number): { want: BlobShape | null; visible: boolean; busy: boolean };

  setLive(live: boolean): void {
    for (const host of this.hosts) host.toggleAttribute('data-blob-live', live);
  }

  resume(): void {
    this.off ??= subscribe(this.tick);
  }

  sleep(): void {
    this.off?.();
    this.off = null;
  }

  recolor(): void {
    this.renderer.setColors(readColors(this.canvas));
    this.redraw();
  }

  redraw(): void {
    this.dirty = true;
    this.resume();
  }

  setQuality(quality: BlobQuality): void {
    this.renderer.setQuality(quality);
    this.redraw();
  }

  private readonly tick = (_time: number, dt: number): boolean => {
    const still = reducedQuery.matches;
    const { want, visible, busy } = this.frame(dt);
    if (!visible || !this.renderer.ready) {
      this.sleep();
      return false;
    }
    const before = this.physics.shape;
    if (want) this.physics.setShape(want, still);
    const changed = this.physics.shape !== before;
    const energy = this.physics.step(dt, still);
    if (!still || changed || this.dirty) {
      this.renderer.render(this.physics.pos);
      this.dirty = false;
      if (!still) engine.record(dt);
    }
    const formed = this.physics.shape !== 'blob';
    this.calm = formed && energy < SETTLED_ENERGY ? this.calm + dt : 0;
    if (!busy && (still || this.calm > SETTLE_S)) {
      this.sleep();
      return false;
    }
    return true;
  };
}

class StaticBlob extends BlobView {
  protected readonly hosts: readonly HTMLElement[];
  onScreen = false;
  /** Mostly in view: morph from the plain blob into the shape. */
  inView = false;

  constructor(canvas: HTMLCanvasElement, seed: number) {
    super(canvas, seed);
    this.hosts = canvas.parentElement ? [canvas.parentElement] : [];
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      if (r.width === 0) return;
      this.physics.setPointer(
        ((e.clientX - r.left) / r.width) * SHAPE_WIDTH,
        ((e.clientY - r.top) / r.height) * SHAPE_HEIGHT,
      );
      this.resume();
    });
    canvas.addEventListener('pointerleave', () => {
      this.physics.setPointer(null);
      this.resume();
    });
  }

  resize(width: number, height: number): void {
    if (this.renderer.resize(width, height, devicePixelRatio)) this.redraw();
  }

  protected frame(): { want: BlobShape | null; visible: boolean; busy: boolean } {
    const shape = parseBlobShape(this.canvas.dataset.active) ?? 'panel';
    const want = reducedQuery.matches || this.inView ? shape : null;
    // The first frame starts the plain blob breathing until the shape is wanted.
    return {
      want: want ?? (this.physics.shape ? null : 'blob'),
      visible: this.onScreen,
      busy: false,
    };
  }
}

class TravelBlob extends BlobView {
  protected readonly hosts: readonly HTMLElement[];
  private readonly slots: readonly HTMLElement[];
  private readonly state = createTravelState<HTMLElement>();
  private readonly anchors = new WeakMap<HTMLElement, number>();
  private readonly mobile = { matches: matches('mobile') };
  private baseWidth = 0;
  private place: TravelFrame | null = null;
  private transform = '';
  private opacity = '';
  /** Slots within a screen of the viewport; nothing to do on scroll without one. */
  readonly near = new Set<Element>();

  constructor(canvas: HTMLCanvasElement, slots: readonly HTMLElement[], seed: number) {
    super(canvas, seed);
    this.slots = slots;
    this.hosts = slots;
    addEventListener('pointermove', this.pointer, { passive: true });
  }

  updateBreakpoint(): void {
    this.mobile.matches = matches('mobile');
    this.resume();
  }

  /** Called on resize: the anchor paddings may have changed. */
  invalidate(): void {
    for (const slot of this.slots) this.anchors.delete(slot);
    // Re-sizes the canvas on the next frame, also for a new device pixel ratio.
    this.baseWidth = 0;
    this.resume();
  }

  private anchorTop(slot: HTMLElement): number | null {
    if (slot.dataset.anchor !== 'top') return null;
    let top = this.anchors.get(slot);
    if (top === undefined) {
      const parent = slot.parentElement;
      top = parent ? parseFloat(getComputedStyle(parent).paddingTop) || 0 : 0;
      this.anchors.set(slot, top);
    }
    return top;
  }

  // Slot rects are read here, at the start of the frame and before any write, so no layout is
  // forced; caching them would break slots inside sticky stages, which move without layout.
  protected frame(): { want: BlobShape | null; visible: boolean; busy: boolean } {
    const slots: TravelSlot<HTMLElement>[] = this.slots.map((el) => {
      const r = el.getBoundingClientRect();
      return {
        key: el,
        rect: { left: r.left, top: r.top, width: r.width, height: r.height },
        active: el.dataset.active ?? null,
        lock: el.hasAttribute('data-lock'),
        anchorTop: this.anchorTop(el),
      };
    });
    const widest = Math.max(0, ...slots.map((s) => s.rect.width));
    if (widest > 0 && Math.abs(widest - this.baseWidth) > 2) {
      this.baseWidth = Math.round(widest);
      this.canvas.style.setProperty('width', `${this.baseWidth}px`);
      this.canvas.style.setProperty('height', `${this.baseWidth * ASPECT}px`);
      if (this.renderer.resize(this.baseWidth, this.baseWidth * ASPECT, devicePixelRatio)) {
        this.redraw();
      }
    }
    const place = travelFrame(this.state, {
      slots,
      viewportWidth: innerWidth,
      viewportHeight: innerHeight,
      now: performance.now() / 1000,
      mobile: this.mobile.matches,
      reducedMotion: reducedQuery.matches,
    });
    this.place = place;
    const scale = this.baseWidth > 0 ? place.width / this.baseWidth : 1;
    const transform = `translate3d(${place.x.toFixed(1)}px, ${place.y.toFixed(1)}px, 0) scale(${scale.toFixed(4)}) rotate(${place.rotate.toFixed(2)}deg)`;
    const opacity = place.opacity.toFixed(3);
    if (transform !== this.transform) {
      this.transform = transform;
      this.canvas.style.setProperty('transform', transform);
    }
    if (opacity !== this.opacity) {
      this.opacity = opacity;
      this.canvas.style.setProperty('opacity', opacity);
    }
    return { want: place.want, visible: place.alive, busy: place.moving };
  }

  /** Maps the pointer through the canvas's last transform; no layout read. */
  private readonly pointer = (e: PointerEvent): void => {
    const place = this.place;
    if (!place || place.opacity <= 0 || place.width <= 0) return;
    const x = ((e.clientX - place.x) / place.width) * SHAPE_WIDTH;
    const y = ((e.clientY - place.y) / (place.width * ASPECT)) * SHAPE_HEIGHT;
    const inside = x > -10 && x < SHAPE_WIDTH + 10 && y > -10 && y < SHAPE_HEIGHT + 10;
    if (inside) this.physics.setPointer(x, y);
    else if (this.physics.hasPointer) this.physics.setPointer(null);
    else return;
    this.resume();
  };
}

function createTravel(slots: HTMLElement[]): TravelBlob | null {
  const canvas = document.createElement('canvas');
  canvas.className = 'blob-travel';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  try {
    const travel = new TravelBlob(canvas, slots, 1);
    travel.recolor();
    return travel;
  } catch {
    canvas.remove();
    return null;
  }
}

function createStatic(canvas: HTMLCanvasElement, seed: number): StaticBlob | null {
  try {
    const blob = new StaticBlob(canvas, seed);
    blob.recolor();
    return blob;
  } catch {
    canvas.hidden = true;
    return null;
  }
}

let started = false;

/** Starts every blob on the page; without WebGL2 the placeholders simply stay. */
export function startBlobs(): void {
  if (started) return;
  started = true;
  const slots = [...document.querySelectorAll<HTMLElement>('[data-slot]')];
  const canvases = [...document.querySelectorAll<HTMLCanvasElement>('canvas[data-blob]')];

  const travel = slots.length > 0 ? createTravel(slots) : null;
  const statics = canvases
    .map((canvas, i) => createStatic(canvas, i + 2))
    .filter((b): b is StaticBlob => b !== null);
  engine.views = [...(travel ? [travel] : []), ...statics];
  for (const view of engine.views) view.setLive(true);

  if (travel) {
    const nearby = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) travel.near.add(e.target);
          else travel.near.delete(e.target);
        }
        if (travel.near.size > 0) travel.resume();
      },
      { rootMargin: '100% 0px' },
    );
    for (const slot of slots) nearby.observe(slot);
    addEventListener(
      'scroll',
      () => {
        if (travel.near.size > 0) travel.resume();
      },
      { passive: true },
    );
    matchMedia(breakpoints.mobile).addEventListener('change', () => {
      travel.updateBreakpoint();
    });
  }

  const byCanvas = new Map(statics.map((b) => [b.canvas, b]));
  if (statics.length > 0) {
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const blob = byCanvas.get(e.target as HTMLCanvasElement);
          if (!blob) continue;
          blob.onScreen = e.isIntersecting;
          blob.inView = e.isIntersecting && e.intersectionRatio > 0.35;
          if (blob.onScreen) blob.resume();
        }
      },
      { threshold: [0, 0.35, 0.6] },
    );
    const sized = new ResizeObserver((entries) => {
      for (const e of entries) {
        const box = e.contentBoxSize[0];
        const width = box?.inlineSize ?? e.contentRect.width;
        byCanvas.get(e.target as HTMLCanvasElement)?.resize(width, width * ASPECT);
      }
    });
    for (const blob of statics) {
      seen.observe(blob.canvas);
      sized.observe(blob.canvas);
    }
  }

  const recolor = (): void => {
    for (const view of engine.views) view.recolor();
  };
  new MutationObserver(recolor).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  darkQuery.addEventListener('change', recolor);

  // A section may switch a slot's shape (e.g. the active feature of a chapter).
  new MutationObserver((records) => {
    for (const r of records) {
      const el = r.target;
      if (travel && el instanceof HTMLElement && el.hasAttribute('data-slot')) travel.resume();
      if (el instanceof HTMLCanvasElement) byCanvas.get(el)?.resume();
    }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-active'] });

  reducedQuery.addEventListener('change', () => {
    for (const view of engine.views) view.redraw();
  });
  addEventListener('resize', () => {
    travel?.invalidate();
    for (const view of engine.views) view.redraw();
  });
}
