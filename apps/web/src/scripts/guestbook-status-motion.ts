import type { StatusView } from '../lib/guestbook-status.ts';
import { prefersReducedMotion, tokenTiming } from './motion.ts';

// Kept out of guestbook-form.ts so that file stays about the form, the submission and the polling.
// The crossfades between the quotes and between the status panels are CSS transitions
// (GuestbookQuote.astro); these are the one-shot accents on the quote, transform only.

// Sending presses the note onto the wall; approval settles it; the others get a small nudge.
const STAMP: Keyframe[] = [
  { transform: 'scale(1.07)' },
  { transform: 'scale(0.965)', offset: 0.38 },
  { transform: 'scale(1)' },
];
const SETTLE: Keyframe[] = [
  { transform: 'scale(1) rotate(0)' },
  { transform: 'scale(1.03) rotate(-0.8deg)', offset: 0.35 },
  { transform: 'scale(0.99) rotate(0.3deg)', offset: 0.7 },
  { transform: 'scale(1) rotate(0)' },
];
const NUDGE: Keyframe[] = [
  { transform: 'translateX(0)' },
  { transform: 'translateX(-6px)', offset: 0.2 },
  { transform: 'translateX(5px)', offset: 0.45 },
  { transform: 'translateX(-3px)', offset: 0.7 },
  { transform: 'translateX(0)' },
];
const ACCENTS: Record<StatusView['state'] | 'checking', Keyframe[] | null> = {
  checking: STAMP,
  approved: SETTLE,
  rejected: NUDGE,
  superseded: NUDGE,
  slow: null,
};

export interface StatusMotion {
  /** Plays the accent for `state` on the quote; nothing under reduced motion. */
  accent: (state: StatusView['state'] | 'checking') => void;
}

export function createStatusMotion({
  quote,
  signal,
}: {
  quote: HTMLElement;
  signal: AbortSignal;
}): StatusMotion {
  let running: Animation | null = null;
  signal.addEventListener('abort', () => running?.cancel(), { once: true });

  return {
    accent(state) {
      running?.cancel();
      running = null;
      const keyframes = ACCENTS[state];
      if (!keyframes || prefersReducedMotion()) return;
      running = quote.animate(keyframes, tokenTiming(quote, '--duration-slow', '--ease-settle'));
    },
  };
}
