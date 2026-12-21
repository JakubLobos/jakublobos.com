// Render quality for the blob: the splat buffer's scale and the canvas pixel ratio cap.
// Weak devices start lower, and a device that keeps missing frames steps down at runtime.

export interface BlobQuality {
  /** Scale of the 640 × 400 density buffer. */
  bufferScale: number;
  maxPixelRatio: number;
}

const FULL: BlobQuality = { bufferScale: 1, maxPixelRatio: 2 };

export const QUALITY_TIERS: readonly BlobQuality[] = [
  FULL,
  { bufferScale: 0.75, maxPixelRatio: 1.5 },
  { bufferScale: 0.5, maxPixelRatio: 1 },
];

export function qualityFor(tier: number): BlobQuality {
  return QUALITY_TIERS[Math.min(Math.max(0, tier), QUALITY_TIERS.length - 1)] ?? FULL;
}

export interface DeviceHints {
  cores?: number | undefined;
  /** GiB, as navigator.deviceMemory reports it. */
  memory?: number | undefined;
}

export function initialTier({ cores, memory }: DeviceHints): number {
  if ((cores !== undefined && cores <= 2) || (memory !== undefined && memory <= 1)) return 2;
  if ((cores !== undefined && cores <= 4) || (memory !== undefined && memory <= 2)) return 1;
  return 0;
}

const WINDOW = 60;
const SLOW_MS = 22;
/** Longer gaps are pauses (a hidden tab, a debugger), not slow frames. */
const OUTLIER_MS = 90;

/** Watches frame times; `record` answers true once the recent average is too slow. */
export class FrameBudget {
  private total = 0;
  private frames = 0;

  record(frameMs: number): boolean {
    if (frameMs <= 0 || frameMs >= OUTLIER_MS) return false;
    this.total += frameMs;
    this.frames += 1;
    if (this.frames < WINDOW) return false;
    const slow = this.total / this.frames > SLOW_MS;
    this.reset();
    return slow;
  }

  reset(): void {
    this.total = 0;
    this.frames = 0;
  }
}
