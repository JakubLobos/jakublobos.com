import { DEFAULT_PAINT, GUESTBOOK_MESSAGE_MAX_LENGTH, type PaintId } from '@portfolio/contracts';
import { isLocale, type Locale } from '../i18n/locales.ts';
import { getSubmissionStatus, submitGuestbookMessage } from '../lib/api/guestbook.ts';
import {
  ANNOUNCE_AT,
  createSubmitController,
  parseFormMessages,
  remainingToAnnounce,
  type FormMessages,
} from '../lib/guestbook-form.ts';
import { isPaintId, textValue } from '../lib/guestbook-paint.ts';
import { quoteSize } from '../lib/guestbook-quote.ts';
import {
  APPROVED_EVENT,
  parseStoredSubmission,
  pollDelay,
  serializeSubmission,
  STORAGE_KEY,
  toStatusStep,
  type StatusView,
  type StoredSubmission,
} from '../lib/guestbook-status.ts';
import { createStatusMotion } from './guestbook-status-motion.ts';
import { bindLimitNudge } from './limit-nudge.ts';

interface Resettable extends HTMLElement {
  reset: () => void;
}

/** `typing-field` (ui/TypingField.astro) clears its value and mirror through `reset()`. */
function isResettable(element: Element | null): element is Resettable {
  return (
    element instanceof HTMLElement && 'reset' in element && typeof element.reset === 'function'
  );
}

function find<T extends Element>(root: ParentNode, selector: string, type: new () => T): T | null {
  const found = root.querySelector(selector);
  return found instanceof type ? found : null;
}

interface Parts {
  form: HTMLFormElement;
  controls: HTMLFieldSetElement;
  field: Resettable;
  body: HTMLInputElement;
  counter: HTMLElement;
  error: HTMLElement;
  announce: HTMLElement;
  honeypot: HTMLInputElement;
  submit: HTMLButtonElement;
  figure: HTMLElement;
  live: HTMLElement;
  liveText: HTMLElement;
  statusLive: HTMLElement;
}

function collect(root: HTMLElement, figure: HTMLElement | null): Parts | null {
  const form = find(root, 'form', HTMLFormElement);
  const controls = find(root, '[data-controls]', HTMLFieldSetElement);
  const field = root.querySelector('typing-field');
  const body = find(root, 'input[name="body"]', HTMLInputElement);
  const counter = find(root, '[data-counter]', HTMLElement);
  const error = find(root, '[data-error]', HTMLElement);
  const announce = find(root, '[data-announce]', HTMLElement);
  const honeypot = find(root, 'input[name="website"]', HTMLInputElement);
  const submit = find(root, '[data-submit]', HTMLButtonElement);
  const live = figure && find(figure, '[data-live]', HTMLElement);
  const liveText = figure && find(figure, '[data-live-text]', HTMLElement);
  const statusLive = figure && find(figure, '[data-status-live]', HTMLElement);
  if (
    !(form && controls && isResettable(field) && body && counter && error && announce) ||
    !(honeypot && submit && figure && live && liveText && statusLive)
  ) {
    return null;
  }
  return {
    form,
    controls,
    field,
    body,
    counter,
    error,
    announce,
    honeypot,
    submit,
    figure,
    live,
    liveText,
    statusLive,
  };
}

function readStored(): StoredSubmission | null {
  try {
    return parseStoredSubmission(sessionStorage.getItem(STORAGE_KEY), Date.now());
  } catch {
    return null;
  }
}

function writeStored(stored: StoredSubmission | null): void {
  try {
    if (stored === null) sessionStorage.removeItem(STORAGE_KEY);
    else sessionStorage.setItem(STORAGE_KEY, serializeSubmission(stored));
  } catch {
    // Private mode or blocked storage: the status still works, only the reload-resume is lost.
  }
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });
}

/** Resolves at once when the tab is visible, otherwise when it becomes visible (or on abort). */
function untilVisible(signal: AbortSignal): Promise<void> {
  if (!document.hidden) return Promise.resolve();
  return new Promise((resolve) => {
    const done = (): void => {
      document.removeEventListener('visibilitychange', onChange);
      resolve();
    };
    const onChange = (): void => {
      if (!document.hidden) done();
    };
    document.addEventListener('visibilitychange', onChange);
    signal.addEventListener('abort', done, { once: true });
  });
}

/** Text of the visible parts of one status panel, for the live region. */
function spokenStatus(figure: HTMLElement, view: StatusView | null): string {
  const state = view?.state ?? 'checking';
  const reason = view?.state === 'rejected' ? view.reason : undefined;
  const panel = figure.querySelector(`[data-panel="${state}"]`);
  if (!panel) return '';
  return Array.from(panel.querySelectorAll<HTMLElement>('[data-say]'))
    .filter((element) => element.dataset.reason === undefined || element.dataset.reason === reason)
    .map((element) => element.textContent.trim())
    .join(' ');
}

function bind(parts: Parts, messages: FormMessages, locale: Locale, signal: AbortSignal): void {
  const { form, controls, field, body, counter, error, announce, honeypot, submit, figure } = parts;
  let previousLength = 0;
  let submitHadFocus = false;

  function syncCounter(): void {
    const { length } = body.value;
    counter.textContent = `${String(length)}/${String(GUESTBOOK_MESSAGE_MAX_LENGTH)}`;
    const remaining = remainingToAnnounce(previousLength, length);
    previousLength = length;
    if (remaining !== null) {
      announce.textContent =
        remaining === 0
          ? messages.limitReached
          : messages.charsLeft.replace('{n}', String(remaining));
    } else if (length < ANNOUNCE_AT[0]) {
      // Clearing lets the same message be announced again when the visitor re-crosses the limit.
      announce.textContent = '';
    }
  }

  function setError(text = '', invalid = false): void {
    error.textContent = text;
    if (invalid) body.setAttribute('aria-invalid', 'true');
    else body.removeAttribute('aria-invalid');
  }

  /** The Button primitive's "sending" look: native disabled, aria-busy and `data-busy`. */
  function setBusy(busy: boolean): void {
    if (busy) {
      submitHadFocus = document.activeElement === submit;
      // The label changes to "Sending…"; pinning the width keeps the button from jumping.
      submit.style.setProperty('min-width', `${String(submit.offsetWidth)}px`);
      submit.setAttribute('aria-busy', 'true');
    } else {
      submit.style.removeProperty('min-width');
      submit.removeAttribute('aria-busy');
    }
    submit.disabled = busy;
    submit.toggleAttribute('data-busy', busy);
    // Read-only rather than disabled, so the field keeps focus and the text can't change mid-send.
    body.readOnly = busy;
    // A disabled button drops focus; hand it back for keyboard users.
    if (!busy && submitHadFocus) submit.focus();
  }

  const motion = createStatusMotion({ quote: parts.live, signal });

  /** The note last sent from this page; the quote keeps showing it while the field is empty. */
  let sent: { body: string; paint: PaintId } | null = null;

  function selectedPaint(): PaintId {
    const checked = form.querySelector<HTMLInputElement>('input[name="paint"]:checked');
    return checked && isPaintId(checked.value) ? checked.value : DEFAULT_PAINT;
  }

  /** The live quote: the field while it has text, otherwise the sent note, otherwise none. */
  function syncPreview(): void {
    const typing = body.value.trim() !== '';
    const shown = typing ? { body: body.value, paint: selectedPaint() } : sent;
    figure.toggleAttribute('data-typing', typing);
    figure.dataset.mode = shown ? 'live' : 'last';
    if (!shown) return;
    parts.liveText.textContent = shown.body;
    // Test hook independent of the look.
    parts.liveText.dataset.paint = shown.paint;
    parts.live.dataset.size = quoteSize(shown.body.length);
    parts.live.style.setProperty('--live-paint', textValue(shown.paint));
  }

  /** Shows one review state under the quote; `null` is "still checking". */
  function render(view: StatusView | null): void {
    const state = view?.state ?? 'checking';
    figure.dataset.status = state;
    if (view?.state === 'rejected') figure.dataset.reason = view.reason;
    else delete figure.dataset.reason;
    parts.statusLive.textContent = spokenStatus(figure, view);
    if (sent) motion.accent(state);
  }

  let watching: AbortController | null = null;
  /** Kept after the budget runs out, so "Check again" can resume the same token. */
  let lastWatched: StoredSubmission | null = null;

  /**
   * Polls the status endpoint until a terminal answer, a 404 or the time budget ends. An approval
   * also refreshes the last-visitor quote.
   */
  async function watch(stored: StoredSubmission): Promise<void> {
    watching?.abort();
    lastWatched = stored;
    const abort = new AbortController();
    watching = abort;
    const stop = abort.signal;
    // A function, so the compiler does not narrow it across the awaits below.
    const stopped = (): boolean => stop.aborted;
    signal.addEventListener(
      'abort',
      () => {
        abort.abort();
      },
      { once: true },
    );

    let elapsed = 0;
    let attempt = 0;
    let final: StatusView = { state: 'slow' };
    for (;;) {
      const wait = pollDelay(attempt, elapsed);
      if (wait === null) break;
      await sleep(wait, stop);
      await untilVisible(stop);
      if (stopped()) return;
      elapsed += wait;
      const startedAt = performance.now();
      const result = await getSubmissionStatus(stored.token);
      if (stopped()) return;
      elapsed += performance.now() - startedAt;
      attempt += 1;
      const step = toStatusStep(result);
      if (step.kind === 'done') {
        final = step.view;
        break;
      }
    }

    // An older watch that was replaced returned above, so only the newest reaches this point.
    writeStored(null);
    watching = null;
    render(final);
    if (final.state === 'approved') document.dispatchEvent(new CustomEvent(APPROVED_EVENT));
  }

  const controller = createSubmitController({
    send: submitGuestbookMessage,
    newId: () => crypto.randomUUID(),
    onBusyChange: setBusy,
  });

  async function submitMessage(): Promise<void> {
    // The message is written only when the outcome arrives, so nothing below it moves meanwhile.
    const outcome = await controller.submit({
      raw: body.value,
      paint: selectedPaint(),
      locale,
      website: honeypot.value,
    });

    switch (outcome.kind) {
      case 'ignored':
        break;
      case 'empty':
        setError();
        body.focus();
        break;
      case 'field-error':
        setError(messages.fieldErrors[outcome.code], true);
        body.focus();
        break;
      case 'failed':
        setError(outcome.reason === 'rate_limited' ? messages.rateLimited : messages.retry);
        break;
      case 'sent':
        setError();
        sent = { body: outcome.body, paint: outcome.paint };
        // Fires `input`, which resyncs the counter and turns the preview into the sent note.
        field.reset();
        render(null);
        {
          const stored = {
            token: outcome.clientRequestId,
            sentAt: Date.now(),
            tint: outcome.paint,
          };
          writeStored(stored);
          void watch(stored);
        }
        break;
    }
  }

  const opts = { signal };

  bindLimitNudge(body, counter, signal);
  body.addEventListener(
    'input',
    () => {
      syncCounter();
      setError();
      syncPreview();
    },
    opts,
  );
  form.addEventListener(
    'submit',
    (event) => {
      event.preventDefault();
      void submitMessage();
    },
    opts,
  );
  // Form restoration and the back-forward cache change the value without an input event.
  window.addEventListener(
    'pageshow',
    () => {
      syncCounter();
      syncPreview();
    },
    opts,
  );

  form.addEventListener(
    'change',
    (event) => {
      if (event.target instanceof HTMLInputElement && event.target.name === 'paint') syncPreview();
    },
    opts,
  );
  figure.addEventListener(
    'click',
    (event) => {
      const action = event.target instanceof Element ? event.target.closest('[data-action]') : null;
      if (!(action instanceof HTMLElement)) return;
      if (action.dataset.action === 'recheck' && lastWatched) {
        render(null);
        void watch(lastWatched);
        return;
      }
      // "Try again": the sent text comes back for editing (unknown after a reload).
      if (sent && body.value === '') {
        body.value = sent.body;
        body.dispatchEvent(new Event('input', { bubbles: true }));
      }
      body.focus();
    },
    opts,
  );

  // A reload mid-review keeps watching; the text is not kept, so only the status shows.
  const resumed = readStored();
  if (resumed !== null) {
    render(null);
    void watch(resumed);
  }

  syncCounter();
  syncPreview();
  // The controls ship disabled; only a working script enables them (NFR-13).
  controls.disabled = false;
}

/** Wires the form, its counter, the submit flow, the live quote and the inline review status. */
class GuestbookFormElement extends HTMLElement {
  #abort: AbortController | null = null;

  connectedCallback(): void {
    const abort = new AbortController();
    this.#abort = abort;
    // The two scripts load independently; `reset()` exists only once the field is upgraded.
    void customElements.whenDefined('typing-field').then(() => {
      if (abort.signal.aborted) return;
      const messages = parseFormMessages(this.dataset.messages);
      const { locale, figure } = this.dataset;
      const parts = collect(this, figure ? document.getElementById(figure) : null);
      if (!messages || !isLocale(locale) || !parts) return;
      bind(parts, messages, locale, abort.signal);
    });
  }

  disconnectedCallback(): void {
    this.#abort?.abort();
    this.#abort = null;
  }
}

customElements.define('guestbook-form', GuestbookFormElement);
