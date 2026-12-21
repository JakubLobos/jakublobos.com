import { describe, expect, it } from 'vitest';
import { BlobPhysics, PARTICLES, SETTLED_ENERGY } from './physics.ts';
import { shapePoints } from './shapes.ts';

const run = (b: BlobPhysics, seconds: number, dt = 1 / 60): number => {
  let e = 0;
  for (let t = 0; t < seconds; t += dt) e = b.step(dt);
  return e;
};

describe('BlobPhysics', () => {
  it('holds N particles in typed arrays', () => {
    const b = new BlobPhysics();
    expect(b.count).toBe(PARTICLES);
    expect(b.pos).toBeInstanceOf(Float32Array);
    expect(b.pos.length).toBe(PARTICLES * 2);
  });

  it('steps deterministically for the same seed', () => {
    const a = new BlobPhysics(7);
    const b = new BlobPhysics(7);
    for (const s of [a, b]) {
      s.setShape('blob');
      run(s, 0.5);
      s.setShape('chat');
      run(s, 0.5);
    }
    expect([...a.pos]).toEqual([...b.pos]);
  });

  it('settles into the target shape', () => {
    const b = new BlobPhysics();
    b.setShape('user');
    const energy = run(b, 3);
    expect(energy).toBeLessThan(SETTLED_ENERGY);
    const pts = shapePoints('user');
    // Every particle ends close to some point of the shape.
    for (let i = 0; i < b.count; i += 37) {
      const x = b.pos[i * 2]!;
      const y = b.pos[i * 2 + 1]!;
      let best = Infinity;
      for (let p = 0; p < pts.length; p += 2) {
        best = Math.min(best, Math.hypot(pts[p]! - x, pts[p + 1]! - y));
      }
      expect(best).toBeLessThan(1);
    }
  });

  it('stays stable with a huge dt', () => {
    const b = new BlobPhysics();
    b.setShape('panel');
    for (let i = 0; i < 50; i++) b.step(5);
    for (const v of b.pos) {
      expect(Number.isFinite(v)).toBe(true);
      expect(v).toBeGreaterThan(-20);
      expect(v).toBeLessThan(180);
    }
  });

  it('pushes particles away from the pointer', () => {
    const b = new BlobPhysics();
    b.setShape('user');
    run(b, 3);
    b.setPointer(80, 33);
    expect(b.step(1 / 60)).toBeGreaterThan(SETTLED_ENERGY);
    run(b, 0.5);
    for (let i = 0; i < b.count; i++) {
      const d = Math.hypot(b.pos[i * 2]! - 80, b.pos[i * 2 + 1]! - 33);
      expect(d).toBeGreaterThan(3);
    }
  });

  it('puts particles straight on their targets when still', () => {
    const b = new BlobPhysics();
    b.setShape('form', true);
    expect(b.step(1 / 60, true)).toBe(0);
    expect(b.time).toBe(0);
    const before = [...b.pos];
    b.step(1 / 60, true);
    expect([...b.pos]).toEqual(before);
  });
});
