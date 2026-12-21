import { describe, expect, it } from 'vitest';
import { createTravelState, travelFrame, type TravelInput, type TravelSlot } from './travel.ts';

const VH = 900;

function slot(
  key: string,
  top: number,
  opts: Partial<TravelSlot<string>> = {},
): TravelSlot<string> {
  return {
    key,
    rect: { left: 100, top, width: 500, height: 312 },
    active: key,
    lock: false,
    anchorTop: null,
    ...opts,
  };
}

const input = (
  slots: TravelSlot<string>[],
  now = 0,
  extra: Partial<TravelInput<string>> = {},
): TravelInput<string> => ({
  slots,
  viewportWidth: 1440,
  viewportHeight: VH,
  now,
  mobile: false,
  reducedMotion: false,
  ...extra,
});

// A slot whose centre sits at the viewport centre.
const CENTRED = VH / 2 - 156;

describe('travelFrame on desktop', () => {
  it('hides when there are no slots', () => {
    const f = travelFrame(createTravelState(), input([]));
    expect(f.opacity).toBe(0);
    expect(f.alive).toBe(false);
  });

  it('takes the shape of a centred slot and sits on it', () => {
    const f = travelFrame(
      createTravelState(),
      input([slot('panel', CENTRED), slot('chat', CENTRED + 2000)]),
    );
    expect(f.want).toBe('panel');
    expect(f.y).toBeCloseTo(CENTRED, 0);
    expect(f.opacity).toBe(1);
  });

  it('is a plain blob halfway between two slots', () => {
    const f = travelFrame(
      createTravelState(),
      input([slot('panel', CENTRED - 500), slot('chat', CENTRED + 500)]),
    );
    expect(f.want).toBe('blob');
    expect(f.y).toBeCloseTo(CENTRED, 0);
  });

  it('parks on the last slot once it scrolls above the centre', () => {
    const f = travelFrame(createTravelState(), input([slot('a', -2000), slot('user', 100)]));
    expect(f.want).toBe('user');
    expect(f.y).toBe(100);
  });

  it('fades out far from every slot', () => {
    const f = travelFrame(createTravelState(), input([slot('a', 5000), slot('b', 9000)]));
    expect(f.opacity).toBe(0);
    expect(f.alive).toBe(false);
  });

  it('glides between locked slots in a timed move', () => {
    const state = createTravelState<string>();
    const lockA = (top: number) => slot('panel', top, { lock: true });
    const lockB = (top: number) => slot('chat', top, { lock: true });
    travelFrame(state, input([lockA(CENTRED), lockB(CENTRED + 1200)], 0));
    // Scrolled 700 px: B is now clearly nearer, so the blob leaves A where it last was.
    const at = (now: number) =>
      travelFrame(state, input([lockA(CENTRED - 700), lockB(CENTRED + 500)], now));
    const start = at(1);
    expect(start.moving).toBe(true);
    expect(start.want).toBe('blob');
    expect(start.y).toBeCloseTo(CENTRED, 0);
    const mid = at(1.4);
    expect(mid.y).toBeCloseTo(CENTRED + 250, 0);
    const end = at(2);
    expect(end.moving).toBe(false);
    expect(end.y).toBe(CENTRED + 500);
    expect(end.opacity).toBeGreaterThan(0);
  });

  it('jumps without a glide under reduced motion', () => {
    const state = createTravelState<string>();
    const reduced = { reducedMotion: true };
    const lockA = (top: number) => slot('panel', top, { lock: true });
    const lockB = (top: number) => slot('chat', top, { lock: true });
    travelFrame(state, input([lockA(CENTRED), lockB(CENTRED + 1200)], 0, reduced));
    const f = travelFrame(state, input([lockA(CENTRED - 1200), lockB(CENTRED)], 1, reduced));
    expect(f.moving).toBe(false);
    expect(f.want).toBe('chat');
  });
});

describe('travelFrame on mobile', () => {
  const mobile = { mobile: true, viewportWidth: 390 };

  it('slides out to the right and enters the next slot', () => {
    const state = createTravelState<string>();
    const a = (top: number) =>
      slot('panel', top, { rect: { left: 20, top, width: 350, height: 219 } });
    const b = (top: number) =>
      slot('shop', top, { rect: { left: 20, top, width: 350, height: 219 } });
    const settled = travelFrame(state, input([a(340), b(1400)], 0, mobile));
    expect(settled.x).toBeGreaterThan(20); // still entering
    const inPlace = travelFrame(state, input([a(340), b(1400)], 1, mobile));
    expect(inPlace.x).toBe(20);
    expect(inPlace.want).toBe('panel');
    const leaving = travelFrame(state, input([a(-800), b(340)], 1.2, mobile));
    expect(leaving.moving).toBe(true);
    expect(leaving.want).toBe('blob');
    const entered = travelFrame(state, input([a(-800), b(340)], 3, mobile));
    const done = travelFrame(state, input([a(-800), b(340)], 4, mobile));
    expect(entered.y).toBe(340);
    expect(done.x).toBe(20);
    expect(done.want).toBe('shop');
  });
});
