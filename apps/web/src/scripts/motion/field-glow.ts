// The light on text fields (components/ui/TypingField.astro): the pointer's place in the hovered
// field as --mx/--my, written once a frame; CSS centres the ring's gradients there.
import { subscribe } from './frame-loop.ts';

const FIELD = '[data-field-glow]';
const TOUCH_LINGER_MS = 260;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const fieldOf = (target: EventTarget | null): HTMLElement | null =>
  target instanceof Element ? target.closest<HTMLElement>(FIELD) : null;

let hovered: HTMLElement | null = null;
let x = 0;
let y = 0;
let pending: (() => void) | null = null;

const write = (): boolean => {
  if (hovered) {
    const box = hovered.getBoundingClientRect();
    hovered.style.setProperty('--mx', `${(x - box.left).toFixed(1)}px`);
    hovered.style.setProperty('--my', `${(y - box.top).toFixed(1)}px`);
  }
  pending?.();
  pending = null;
  return false;
};

const follow = (e: PointerEvent): void => {
  if (reduced.matches) return;
  x = e.clientX;
  y = e.clientY;
  pending ??= subscribe(write);
};

// pointerover fires only when the pointer crosses an element edge, so moves outside fields stop
// at the first check below.
document.addEventListener(
  'pointerover',
  (e) => {
    hovered = fieldOf(e.target);
  },
  { passive: true },
);

document.addEventListener(
  'pointermove',
  (e) => {
    if (hovered) follow(e);
  },
  { passive: true },
);

let touched: HTMLElement | null = null;
let linger: ReturnType<typeof setTimeout> | undefined;

document.addEventListener(
  'pointerdown',
  (e) => {
    if (e.pointerType === 'mouse') return;
    const field = fieldOf(e.target);
    if (!field) return;
    clearTimeout(linger);
    if (touched && touched !== field) delete touched.dataset.touch;
    hovered = field;
    follow(e);
    field.dataset.touch = '';
    touched = field;
  },
  { passive: true },
);

const release = (): void => {
  const field = touched;
  if (!field) return;
  linger = setTimeout(() => {
    delete field.dataset.touch;
    touched = null;
  }, TOUCH_LINGER_MS);
};

document.addEventListener('pointerup', release, { passive: true });
document.addEventListener('pointercancel', release, { passive: true });
