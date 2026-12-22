// The live jelly face of every [data-drop] button: an SVG body, rim, shadows and highlights drawn
// from lib/motion/drop-physics.ts. Button.astro loads it lazily, only when motion is welcome.
// It runs on the shared frame loop only while a drop moves; colours come from CSS (Button.astro).
import {
  DROP_BLEED,
  createDropState,
  dropLook,
  holdPress,
  isSettled,
  outlinePath,
  pillOutline,
  pointerEnter,
  pointerLeave,
  pointerMove,
  pressEnd,
  pressStart,
  releasePress,
  resetDrop,
  settle,
  stepDrop,
  type DropState,
  type Ellipse,
  type PillOutline,
} from '../../lib/motion/drop-physics.ts';
import { subscribe } from './frame-loop.ts';

const NS = 'http://www.w3.org/2000/svg';
const SELECTOR = '[data-drop]';
const MOTION_OK = '(prefers-reduced-motion: no-preference) and (forced-colors: none)';
const INERT_ATTRS = ['data-busy', 'data-done', 'disabled', 'aria-disabled'];
const LIGHT_ELEVATION = 56;

interface Parts {
  layers: Element[];
  svg: SVGSVGElement;
  path: SVGPathElement;
  hole: SVGCircleElement;
  shadow: SVGUseElement;
  nearShadow: SVGUseElement;
  glow: SVGEllipseElement;
  caustic: SVGEllipseElement;
  pressed: SVGUseElement;
  inset: SVGUseElement;
  pressedEdge: SVGUseElement;
  dent: SVGEllipseElement;
  relief: SVGFEDiffuseLightingElement;
  highlight: SVGEllipseElement;
  innerEdge: SVGUseElement;
  spec: SVGEllipseElement;
}

interface Drop {
  el: HTMLElement;
  blue: boolean;
  state: DropState;
  parts: Parts;
  labels: HTMLElement[];
  outline: PillOutline | null;
  /** Unsubscribes from the frame loop while the drop moves. */
  stop: (() => void) | null;
  /** Button centre in client coordinates, cached outside the frame loop. */
  centre: { x: number; y: number; epoch: number } | null;
  lift: number;
  events: AbortController;
}

type Attrs = Record<string, string | number>;

let uid = 0;
// Bumped on any scroll so cached button positions are re-read on the next pointer event.
let scrollEpoch = 0;
const drops = new Map<HTMLElement, Drop>();
let observers: { io: IntersectionObserver; ro: ResizeObserver; mo: MutationObserver } | null = null;

function make<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Attrs,
  parent?: Element,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  parent?.append(node);
  return node;
}

const isInert = (el: HTMLElement): boolean =>
  el.hasAttribute('data-busy') ||
  el.hasAttribute('data-done') ||
  el.hasAttribute('disabled') ||
  el.getAttribute('aria-disabled') === 'true';

/** Gradient stops: [offset, class, opacity]. The class carries the colour token. */
function stops(gradient: Element, list: [number, string, number][]): void {
  for (const [offset, cls, opacity] of list) {
    make('stop', { offset, class: cls, 'stop-opacity': opacity }, gradient);
  }
}

/** A lighting pass turned into highlight and shade alphas, each filled with a token colour. */
function reliefFilter(defs: Element, id: string, blue: boolean): SVGFEDiffuseLightingElement {
  const filter = make(
    'filter',
    {
      id,
      x: '-40%',
      y: '-40%',
      width: '180%',
      height: '180%',
      'color-interpolation-filters': 'sRGB',
    },
    defs,
  );
  make('feGaussianBlur', { in: 'SourceAlpha', stdDeviation: 3.5, result: 'height' }, filter);
  const relief = make(
    'feDiffuseLighting',
    { in: 'height', surfaceScale: -1.5, diffuseConstant: 1, result: 'lit' },
    filter,
  );
  make('feDistantLight', { azimuth: 235, elevation: LIGHT_ELEVATION }, relief);
  // A flat surface lights to sin(elevation); brighter is a highlight, darker a shade.
  const flat = Math.sin((LIGHT_ELEVATION * Math.PI) / 180);
  for (const [name, gain] of [
    ['hi', blue ? 1.9 : 2.5],
    ['sh', blue ? -1.6 : -1],
  ] as const) {
    make(
      'feColorMatrix',
      {
        in: 'lit',
        type: 'matrix',
        values: `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${gain} 0 0 0 ${(-gain * flat).toFixed(4)}`,
        result: `${name}-a`,
      },
      filter,
    );
    make(
      'feFlood',
      { class: name === 'hi' ? 'drop-flood-sheen' : 'drop-flood-shade', result: `${name}-c` },
      filter,
    );
    make(
      'feComposite',
      { in: `${name}-c`, in2: `${name}-a`, operator: 'in', result: name },
      filter,
    );
  }
  const merge = make('feMerge', {}, filter);
  make('feMergeNode', { in: 'sh' }, merge);
  make('feMergeNode', { in: 'hi' }, merge);
  return relief;
}

function blur(defs: Element, id: string, deviation: number, x: string, y: string): void {
  const filter = make(
    'filter',
    { id, x, y, width: `${-2 * parseFloat(x) + 100}%`, height: `${-2 * parseFloat(y) + 100}%` },
    defs,
  );
  make('feGaussianBlur', { stdDeviation: deviation }, filter);
}

function build(el: HTMLElement): Parts {
  const id = `drop-${++uid}`;
  const url = (name: string): string => `url(#${id}-${name})`;
  const blue = el.dataset.drop === 'blue';

  const glass = document.createElement('span');
  glass.className = 'drop-layer drop-glass';
  glass.setAttribute('aria-hidden', 'true');
  const svg = make('svg', {
    class: 'drop-layer drop-svg',
    'aria-hidden': 'true',
    focusable: 'false',
  });
  const defs = make('defs', {}, svg);

  // One outline path; every outline layer is a <use> of it, so a frame writes `d` once.
  const path = make('path', { id: `${id}-p` }, defs);
  const use = (attrs: Attrs, parent: Element): SVGUseElement =>
    make('use', { href: `#${id}-p`, ...attrs }, parent);
  use({}, make('clipPath', { id: `${id}-c` }, defs));

  const body = make('linearGradient', { id: `${id}-b`, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  stops(body, [
    [0, 'drop-stop-top', 1],
    [blue ? 0.5 : 0.55, 'drop-stop-mid', 1],
    [1, 'drop-stop-bottom', 1],
  ]);
  stops(make('radialGradient', { id: `${id}-k` }, defs), [
    [0, 'drop-stop-glow', 1],
    [1, 'drop-stop-glow', 0],
  ]);
  stops(make('radialGradient', { id: `${id}-h` }, defs), [
    [0, 'drop-stop-sheen', 0.92],
    [0.6, 'drop-stop-sheen', 0.35],
    [1, 'drop-stop-sheen', 0],
  ]);
  // Only the alpha of the dent's fill matters: it is the height map the lighting reads.
  stops(make('radialGradient', { id: `${id}-hg` }, defs), [
    [0, 'drop-stop-mask', 1],
    [0.25, 'drop-stop-mask', 0.92],
    [0.5, 'drop-stop-mask', 0.62],
    [0.72, 'drop-stop-mask', 0.28],
    [0.88, 'drop-stop-mask', 0.08],
    [1, 'drop-stop-mask', 0],
  ]);
  const relief = reliefFilter(defs, `${id}-L`, blue);
  blur(defs, `${id}-s`, 4.5, '-30%', '-60%');
  blur(defs, `${id}-g`, 1.2, '-30%', '-60%');
  blur(defs, `${id}-f`, 2.4, '-20%', '-40%');
  blur(defs, `${id}-i`, 2.6, '-20%', '-60%');
  blur(defs, `${id}-o`, 4, '-50%', '-50%');

  // Luminance masks: the shadow shows only outside the body, the highlight not under the finger.
  const box = { x: 0, y: 0, width: '100%', height: '100%' };
  const highlightMask = make('mask', { id: `${id}-hm`, maskUnits: 'userSpaceOnUse', ...box }, defs);
  make('rect', { ...box, class: 'drop-mask-keep' }, highlightMask);
  const hole = make('circle', { r: 0, class: 'drop-mask-cut', filter: url('o') }, highlightMask);
  const shadowMask = make('mask', { id: `${id}-m`, maskUnits: 'userSpaceOnUse', ...box }, defs);
  make('rect', { ...box, class: 'drop-mask-keep' }, shadowMask);
  use({ class: 'drop-mask-cut' }, shadowMask);

  const below = make('g', { mask: url('m') }, svg);
  const shadow = use({ class: 'drop-shadow', filter: url('s') }, below);
  const nearShadow = use({ class: 'drop-shadow-near', filter: url('g') }, below);

  const inside = make('g', { 'clip-path': url('c') }, svg);
  use({ fill: url('b') }, inside);
  const caustic = make('ellipse', { fill: url('k') }, inside);
  const glow = make('ellipse', { fill: url('h'), opacity: 0 }, inside);
  use({ class: 'drop-rim', fill: 'none', 'stroke-width': 7, filter: url('f') }, inside);
  const pressed = use({ class: 'drop-pressed', opacity: 0 }, inside);
  const inset = use(
    { class: 'drop-pressed-inset', fill: 'none', 'stroke-width': 9, filter: url('i'), opacity: 0 },
    inside,
  );
  const pressedEdge = use(
    {
      class: 'drop-edge-pressed',
      fill: 'none',
      'stroke-width': 1.4,
      transform: 'translate(0 -1.4)',
      opacity: 0,
    },
    inside,
  );
  const dent = make('ellipse', { fill: url('hg'), filter: url('L'), opacity: 0 }, inside);
  const highlight = make('ellipse', { fill: url('h'), mask: url('hm') }, inside);
  const innerEdge = use(
    { class: 'drop-edge-inner', fill: 'none', 'stroke-width': 1.6, transform: 'translate(0 1.3)' },
    inside,
  );
  use({ class: 'drop-edge', fill: 'none', 'stroke-width': 1 }, svg);
  const spec = make('ellipse', { class: 'drop-spec' }, svg);

  el.prepend(glass, svg);
  return {
    layers: [glass, svg],
    svg,
    path,
    hole,
    shadow,
    nearShadow,
    glow,
    caustic,
    pressed,
    inset,
    pressedEdge,
    dent,
    relief,
    highlight,
    innerEdge,
    spec,
  };
}

// Skips writes that change nothing, so a resting hover costs no style or paint work.
function set(node: Element, name: string, value: string): void {
  if (node.getAttribute(name) !== value) node.setAttribute(name, value);
}

const fixed = (value: number, digits = 2): string => value.toFixed(digits);

function ellipse(node: SVGEllipseElement, e: Ellipse, withOpacity = true): void {
  set(node, 'cx', fixed(e.cx));
  set(node, 'cy', fixed(e.cy));
  set(node, 'rx', fixed(e.rx));
  set(node, 'ry', fixed(e.ry));
  if (withOpacity) set(node, 'opacity', fixed(e.opacity, 3));
}

function setTransform(node: HTMLElement, value: string | null): void {
  if (value === null) node.style.removeProperty('transform');
  else node.style.transform = value;
}

function draw(drop: Drop): void {
  const { state, outline, parts: p } = drop;
  if (outline === null) return;
  set(p.path, 'd', outlinePath(state, outline));
  const look = dropLook(state, outline, drop.blue);
  ellipse(p.glow, look.glow);
  ellipse(p.highlight, look.highlight);
  ellipse(p.spec, look.spec);
  set(p.spec, 'transform', `rotate(-14 ${fixed(look.spec.cx)} ${fixed(look.spec.cy)})`);
  ellipse(p.caustic, look.caustic, false);
  ellipse(p.dent, look.dent);
  set(p.relief, 'surfaceScale', fixed(look.dentRelief));
  set(p.hole, 'cx', fixed(look.dent.cx));
  set(p.hole, 'cy', fixed(look.dent.cy));
  set(p.hole, 'r', fixed(look.holeRadius));
  set(p.shadow, 'transform', `translate(0 ${fixed(look.shadowY)})`);
  set(p.shadow, 'opacity', fixed(look.shadowOpacity, 3));
  set(p.nearShadow, 'transform', `translate(0 ${fixed(look.nearShadowY)})`);
  set(p.nearShadow, 'opacity', fixed(look.nearShadowOpacity, 3));
  set(p.pressed, 'opacity', fixed(look.darken, 3));
  set(p.inset, 'transform', `translate(0 ${fixed(look.insetY)})`);
  set(p.inset, 'opacity', fixed(look.insetOpacity, 3));
  set(p.pressedEdge, 'opacity', fixed(look.lowerEdge, 3));
  set(p.innerEdge, 'opacity', fixed(look.innerEdge, 3));

  // At rest no inline transform is left, so the static CSS states keep full control.
  const lift = Math.abs(look.lift) < 0.01 ? 0 : look.lift;
  if (lift !== drop.lift) setTransform(drop.el, lift === 0 ? null : `translateY(${fixed(lift)}px)`);
  drop.lift = lift;
  const label =
    look.labelY < 0.005
      ? null
      : `translateY(${fixed(look.labelY)}px) scale(${fixed(look.labelScale, 4)})`;
  for (const node of drop.labels) setTransform(node, label);
}

function stopTicking(drop: Drop): void {
  drop.stop?.();
  drop.stop = null;
}

function rest(drop: Drop): void {
  stopTicking(drop);
  resetDrop(drop.state);
  draw(drop);
}

/** Busy: sink into the press face and hold it (Button.astro adds the circling light). Sent or
 *  disabled: rest. Busy no more: let go with the release bulge. */
function sync(drop: Drop): void {
  const { el, state } = drop;
  const busy = el.hasAttribute('data-busy');
  if (busy && !state.held) {
    holdPress(state);
    run(drop);
  } else if (!busy && state.held) {
    releasePress(state);
    if (isInert(el)) rest(drop);
    else run(drop);
  } else if (!busy && isInert(el)) {
    rest(drop);
  }
}

function run(drop: Drop): void {
  if (drop.stop !== null || drop.outline === null) return;
  drop.stop = subscribe((_time, dt) => {
    if (drop.outline === null) return false;
    stepDrop(drop.state, drop.outline, dt);
    const done = isSettled(drop.state);
    if (done) settle(drop.state);
    draw(drop);
    if (done) stopTicking(drop);
    return !done;
  });
}

/** Pointer position relative to the button's centre; the rect is read only when stale. */
function local(drop: Drop, event: PointerEvent, fresh: boolean): [number, number] {
  if (fresh || drop.centre?.epoch !== scrollEpoch) {
    const rect = drop.el.getBoundingClientRect();
    drop.centre = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2 - drop.lift,
      epoch: scrollEpoch,
    };
  }
  return [event.clientX - drop.centre.x, event.clientY - drop.centre.y];
}

function bind(drop: Drop): void {
  const { el, state } = drop;
  const signal = drop.events.signal;
  let release: AbortController | null = null;

  const up = (): void => {
    release?.abort();
    release = null;
    if (!state.down) return;
    pressEnd(state);
    run(drop);
  };

  el.addEventListener(
    'pointerenter',
    (event) => {
      // Touch has no hover: a tap only squashes.
      if (event.pointerType === 'touch' || isInert(el)) return;
      pointerEnter(state, ...local(drop, event, true));
      run(drop);
    },
    { signal },
  );
  el.addEventListener(
    'pointermove',
    (event) => {
      if (!state.inside && !state.down) return;
      pointerMove(state, ...local(drop, event, false));
      run(drop);
    },
    { signal },
  );
  el.addEventListener(
    'pointerleave',
    () => {
      if (!state.inside) return;
      pointerLeave(state);
      run(drop);
    },
    { signal },
  );
  el.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0 || isInert(el)) return;
      pressStart(state, ...local(drop, event, true));
      // The press lasts until the pointer is released anywhere; no pointer capture, so a click
      // still needs the release over the button.
      release?.abort();
      release = new AbortController();
      for (const type of ['pointerup', 'pointercancel']) {
        window.addEventListener(type, up, { signal: release.signal });
      }
      run(drop);
    },
    { signal },
  );
  signal.addEventListener('abort', () => release?.abort());

  // Keys that activate the element: Enter, and Space on a button.
  const activates = (event: KeyboardEvent): boolean =>
    event.key === 'Enter' || (event.key === ' ' && el instanceof HTMLButtonElement);
  el.addEventListener(
    'keydown',
    (event) => {
      if (event.repeat || !activates(event) || isInert(el)) return;
      pressStart(state, 0, 0);
      run(drop);
    },
    { signal },
  );
  el.addEventListener(
    'keyup',
    (event) => {
      if (activates(event)) up();
    },
    { signal },
  );
  el.addEventListener('blur', up, { signal });
}

function enhance(el: HTMLElement): void {
  if (drops.has(el) || observers === null) return;
  const drop: Drop = {
    el,
    blue: el.dataset.drop === 'blue',
    state: createDropState(),
    parts: build(el),
    labels: [
      ...el.querySelectorAll<HTMLElement>(':scope > [data-drop-label], :scope > [data-drop-icon]'),
    ],
    outline: null,
    stop: null,
    centre: null,
    lift: 0,
    events: new AbortController(),
  };
  drops.set(el, drop);
  bind(drop);
  // Already busy: the hold starts once the first resize gives the drop an outline.
  if (el.hasAttribute('data-busy')) holdPress(drop.state);
  observers.ro.observe(el);
}

function resize(drop: Drop, width: number, height: number): void {
  if (width <= 0 || height <= 0) return;
  drop.outline = pillOutline(width, height);
  drop.centre = null;
  set(
    drop.parts.svg,
    'viewBox',
    `0 0 ${fixed(width + 2 * DROP_BLEED)} ${fixed(height + 2 * DROP_BLEED)}`,
  );
  draw(drop);
  // The static face hands over only once the live one has something to show.
  drop.el.classList.add('is-live');
  if (!warmed) warmUp(drop);
  if (drop.state.held) run(drop);
}

// The first lighting filter on a page costs one long frame (~80 ms at 4x CPU throttle), so it is
// painted once, nearly invisible, before anyone presses.
let warmed = false;
function warmUp(drop: Drop): void {
  warmed = true;
  set(drop.parts.dent, 'opacity', '0.01');
  let frames = 0;
  const done = subscribe(() => {
    if (++frames < 2) return true;
    done();
    if (drop.stop === null) draw(drop);
    return false;
  });
}

function dispose(drop: Drop): void {
  stopTicking(drop);
  drop.events.abort();
  observers?.ro.unobserve(drop.el);
  observers?.io.unobserve(drop.el);
  for (const layer of drop.parts.layers) layer.remove();
  drop.el.classList.remove('is-live');
  setTransform(drop.el, null);
  for (const node of drop.labels) setTransform(node, null);
  drops.delete(drop.el);
}

function watch(root: ParentNode): void {
  if (observers === null) return;
  if (root instanceof HTMLElement && root.matches(SELECTOR)) observers.io.observe(root);
  for (const el of root.querySelectorAll<HTMLElement>(SELECTOR)) observers.io.observe(el);
}

function start(): void {
  if (observers !== null) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        // Built when it first nears the viewport; off screen it rests and costs nothing.
        if (entry.isIntersecting) enhance(el);
        const drop = drops.get(el);
        // A held drop settles on its own within a few frames and must stay pressed.
        if (!entry.isIntersecting && drop?.stop && !drop.state.held) rest(drop);
      }
    },
    { rootMargin: '200px' },
  );
  const ro = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const drop = drops.get(entry.target as HTMLElement);
      const size = entry.borderBoxSize[0];
      if (drop !== undefined && size !== undefined) resize(drop, size.inlineSize, size.blockSize);
    }
  });
  const mo = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes') {
        const drop = drops.get(record.target as HTMLElement);
        if (drop !== undefined) sync(drop);
        continue;
      }
      for (const node of record.addedNodes) if (node instanceof HTMLElement) watch(node);
      if (record.removedNodes.length > 0) {
        for (const drop of [...drops.values()]) if (!drop.el.isConnected) dispose(drop);
      }
    }
  });
  observers = { io, ro, mo };
  mo.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: INERT_ATTRS,
  });
  watch(document);
}

function stop(): void {
  if (observers === null) return;
  for (const drop of [...drops.values()]) dispose(drop);
  observers.io.disconnect();
  observers.ro.disconnect();
  observers.mo.disconnect();
  observers = null;
}

const motion = matchMedia(MOTION_OK);
motion.addEventListener('change', () => {
  if (motion.matches) start();
  else stop();
});
addEventListener('scroll', () => scrollEpoch++, { passive: true, capture: true });
if (motion.matches) start();
