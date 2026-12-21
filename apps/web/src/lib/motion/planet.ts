// Pure maths for the planet renderer (scripts/motion/planet.ts).

/** The texture (assets/decor/planet.webp): the sphere's centre and radius in source pixels. */
export const PLANET_TEXTURE = {
  width: 2260,
  height: 1370,
  centerX: 1129.5,
  centerY: 1129.4,
  radius: 992,
} as const;

export const PLANET_ASPECT = PLANET_TEXTURE.height / PLANET_TEXTURE.width;

/** The prototype's slow rock: ±0.3 rad over a 100 s period. */
const SWING_RAD = 0.3;
const PERIOD_S = 100;
/** Device-pixel movement at the sphere's centre that earns a redraw. */
const REDRAW_PX = 0.5;
const MAX_DPR = 1.5;

export function planetAngle(seconds: number): number {
  return SWING_RAD * Math.sin((seconds * 2 * Math.PI) / PERIOD_S);
}

export interface BufferSize {
  width: number;
  height: number;
}

/** Drawing-buffer size: DPR capped at 1.5 and never wider than the texture, so no upscaling. */
export function planetBufferSize(cssWidth: number, dpr: number, textureWidth: number): BufferSize {
  const width = Math.max(2, Math.min(textureWidth, Math.round(cssWidth * Math.min(dpr, MAX_DPR))));
  return { width, height: Math.round(width * PLANET_ASPECT) };
}

/**
 * The rotation is slow, so a frame is drawn only once the surface has moved half a device pixel
 * since the last one; most frames of the loop draw nothing.
 */
export function needsRedraw(lastAngle: number, angle: number, bufferWidth: number): boolean {
  const radiusPx = (PLANET_TEXTURE.radius / PLANET_TEXTURE.width) * bufferWidth;
  return Math.abs(angle - lastAngle) * radiusPx >= REDRAW_PX;
}

export type PlanetPlacement = 'hero' | 'footer';

export interface PlanetLook {
  /** CSS filter equivalents applied in the shader: brightness, saturation, contrast. */
  tone: readonly [number, number, number];
  /** uv.y range of the bottom fade (the prototype's mask); [2, 3] means none. */
  fade: readonly [number, number];
}

export const PLANET_LOOKS: Record<PlanetPlacement, PlanetLook> = {
  hero: { tone: [1, 1, 1], fade: [0.391, 0.554] },
  footer: { tone: [0.5, 0.85, 1.05], fade: [2, 3] },
};

export function parsePlacement(value: string | undefined): PlanetPlacement {
  return value === 'footer' ? 'footer' : 'hero';
}

export interface HostView {
  visible: boolean;
  /** Visible area, to choose between two planets on screen at once. */
  area: number;
}

/** Index of the host that gets the one WebGL canvas: the most visible one, or -1. */
export function pickHost(hosts: readonly HostView[]): number {
  let best = -1;
  for (const [i, host] of hosts.entries()) {
    if (!host.visible) continue;
    if (best < 0 || host.area > (hosts[best]?.area ?? 0)) best = i;
  }
  return best;
}
