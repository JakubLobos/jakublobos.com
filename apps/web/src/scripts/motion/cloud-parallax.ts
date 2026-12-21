// Pointer parallax for the guestbook clouds: the pointer's place in the viewport, written once a
// frame as two custom properties on the cloud layer only; CSS turns them into transforms.
import { subscribe } from './frame-loop.ts';

const layers = document.querySelectorAll<HTMLElement>('[data-clouds]');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

for (const layer of layers) {
  const scope = layer.parentElement;
  if (!scope) continue;
  let x = 0;
  let y = 0;
  let pending: (() => void) | null = null;

  const write = (): boolean => {
    layer.style.setProperty('--cloud-x', x.toFixed(3));
    layer.style.setProperty('--cloud-y', y.toFixed(3));
    pending?.();
    pending = null;
    return false;
  };

  // Viewport-relative, so no layout is read; the section spans the viewport's width anyway.
  scope.addEventListener(
    'pointermove',
    (e) => {
      if (!finePointer.matches || reduced.matches) return;
      x = e.clientX / innerWidth - 0.5;
      y = e.clientY / innerHeight - 0.5;
      pending ??= subscribe(write);
    },
    { passive: true },
  );
}
