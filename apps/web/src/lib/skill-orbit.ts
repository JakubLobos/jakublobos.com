/**
 * Geometry of the Skills section, computed at build time: chip positions on the desktop orbit
 * and the curved-text arcs of the mobile radial. Pure, no DOM.
 */

export interface OrbitRing {
  /** Distance from the centre, in % of the orbit box (50 is its edge). */
  radius: number;
  /** Angle of the first chip, in degrees clockwise from 3 o'clock. */
  offset: number;
}

/** Inner to outer. The offsets stagger the rings so chips don't line up radially. */
export const ORBIT_RINGS: readonly OrbitRing[] = [
  { radius: 19, offset: -90 },
  { radius: 35, offset: -54 },
  { radius: 48, offset: -28.3 },
];

export interface ChipPlacement {
  /** Centre of the chip, in % of the orbit box. */
  x: number;
  y: number;
}

const round = (n: number): number => Math.round(n * 100) / 100;

/** Spreads `count` chips evenly around a ring, starting at its offset. */
export function placeOnRing(count: number, ring: OrbitRing): ChipPlacement[] {
  return Array.from({ length: count }, (_, k) => {
    const angle = ((ring.offset + (k * 360) / count) * Math.PI) / 180;
    return {
      x: round(50 + ring.radius * Math.cos(angle)),
      y: round(50 + ring.radius * Math.sin(angle)),
    };
  });
}

/**
 * Splits a ring's names between its upper and lower arc, in order. The upper arc is longer
 * (its text sits outside the circle on the wide side), so it takes the odd one.
 */
export function splitArc<T>(items: readonly T[]): { top: T[]; bottom: T[] } {
  const half = Math.ceil(items.length / 2);
  return { top: items.slice(0, half), bottom: items.slice(half) };
}

export interface RadialRing {
  /** Circle radius in the 400-unit viewBox. */
  radius: number;
  fontSize: number;
  /** Baseline shift off the circle for the upper and lower text, so both sit outside it. */
  dyTop: number;
  dyBottom: number;
  /** How far the text turns while the section scrolls through the viewport, in degrees. */
  sweep: number;
}

export const RADIAL_CENTRE = 200;

export const RADIAL_RINGS: readonly RadialRing[] = [
  { radius: 88, fontSize: 19, dyTop: -8, dyBottom: 21, sweep: 39.6 },
  { radius: 140, fontSize: 16.5, dyTop: -8, dyBottom: 19, sweep: 32.4 },
  { radius: 190, fontSize: 15, dyTop: -8, dyBottom: 17, sweep: 25.2 },
];

/**
 * A half circle from 9 to 3 o'clock, over the top or under the bottom. Both run left to right,
 * so text on either reads upright.
 */
export function arcPath(radius: number, half: 'top' | 'bottom', centre = RADIAL_CENTRE): string {
  const sweepFlag = half === 'top' ? 1 : 0;
  return `M ${centre - radius} ${centre} A ${radius} ${radius} 0 0 ${sweepFlag} ${centre + radius} ${centre}`;
}
