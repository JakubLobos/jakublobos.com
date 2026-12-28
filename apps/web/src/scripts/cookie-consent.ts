import type { ConsentChoice } from '../lib/consent.ts';
import { consentStore } from './consent-store.ts';

// Matches the design's delay; the banner never appears on first paint.
const SHOW_DELAY_MS = 900;

// The owner paused the banner on phones for now: there it opens only from "Cookie settings".
const PHONE = '(width < 760px), (width < 1180px) and (height < 600px)';

function isChoice(value: string | undefined): value is ConsentChoice {
  return value === 'all' || value === 'essential';
}

/**
 * The consent banner. While no choice is stored it appears on its own (not on phones), without
 * taking focus (keyboard users reach it by tabbing; it sits last in the DOM). It reopens from the footer's
 * `[data-cookie-settings]` button, and that user-initiated open does move focus onto the banner.
 * After a choice, focus that was inside the banner returns to the footer button.
 */
class CookieBannerElement extends HTMLElement {
  #abort = new AbortController();
  #timer: number | undefined;

  connectedCallback() {
    const banner = this.querySelector<HTMLElement>('[role="region"]');
    if (!banner) return;
    const { signal } = this.#abort;
    const settings = document.querySelectorAll<HTMLElement>('[data-cookie-settings]');

    const show = () => {
      clearTimeout(this.#timer);
      banner.hidden = false;
    };

    const showUnasked = () => {
      if (!matchMedia(PHONE).matches) show();
    };

    const hide = () => {
      clearTimeout(this.#timer);
      const hadFocus = banner.contains(document.activeElement);
      banner.hidden = true;
      if (hadFocus) settings[0]?.focus();
    };

    for (const button of banner.querySelectorAll<HTMLElement>('[data-consent]')) {
      button.addEventListener(
        'click',
        () => {
          const choice = button.dataset.consent;
          if (isChoice(choice)) consentStore.set(choice);
          hide();
        },
        { signal },
      );
    }

    for (const trigger of settings) {
      trigger.addEventListener(
        'click',
        () => {
          show();
          banner.focus();
        },
        { signal },
      );
    }

    // Another tab decided, or cleared the choice.
    const unsubscribe = consentStore.subscribe((state) => {
      if (state === 'unknown') showUnasked();
      else hide();
    });
    signal.addEventListener('abort', unsubscribe);

    if (consentStore.get() === 'unknown') {
      this.#timer = window.setTimeout(showUnasked, SHOW_DELAY_MS);
    }
  }

  disconnectedCallback() {
    clearTimeout(this.#timer);
    this.#abort.abort();
  }
}

customElements.define('cookie-banner', CookieBannerElement);
