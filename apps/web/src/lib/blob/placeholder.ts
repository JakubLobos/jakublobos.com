// The outline of the resting plain blob as an SVG path (viewBox 0 0 160 100): the static
// placeholder shown without JavaScript or WebGL, and before the engine has loaded.

const SAMPLES = 36;
/** The disc's radius plus the margin the splats add around it. */
const RADIUS = 31;

export function placeholderPath(): string {
  const pts = Array.from({ length: SAMPLES }, (_, i) => {
    const a = (i / SAMPLES) * Math.PI * 2;
    // The physics' undulation at t = 0.
    const s = 1 + 0.09 * Math.sin(3 * a) + 0.05 * Math.sin(5 * a + 1.7);
    return [80 + Math.cos(a) * RADIUS * s, 50 + Math.sin(a) * RADIUS * 0.92 * s] as const;
  });
  const at = (i: number): readonly [number, number] => pts[(i + SAMPLES) % SAMPLES] ?? [80, 50];
  const f = (v: number): string => v.toFixed(1);
  const [x0, y0] = at(0);
  let d = `M${f(x0)} ${f(y0)}`;
  // Catmull-Rom through the samples, written as cubic Béziers.
  for (let i = 0; i < SAMPLES; i++) {
    const [ax, ay] = at(i - 1);
    const [bx, by] = at(i);
    const [cx, cy] = at(i + 1);
    const [dx, dy] = at(i + 2);
    d += `C${f(bx + (cx - ax) / 6)} ${f(by + (cy - ay) / 6)} ${f(cx - (dx - bx) / 6)} ${f(cy - (dy - by) / 6)} ${f(cx)} ${f(cy)}`;
  }
  return `${d}Z`;
}

let ids = 0;

/** Unique per page build, for the placeholder's gradient. */
export function placeholderId(): string {
  ids += 1;
  return `blob-shadow-${ids}`;
}
