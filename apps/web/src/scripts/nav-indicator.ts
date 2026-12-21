// The nav pill's sliding chip: it sits under the current section's link (scroll-spy's
// aria-current) and follows the pointer while it hovers a link.
const indicator = document.querySelector<HTMLElement>('[data-nav-indicator]');
const nav = indicator?.closest<HTMLElement>('[data-nav-links]');

if (indicator && nav) {
  const place = (target?: HTMLElement | null) => {
    const link = target ?? nav.querySelector<HTMLElement>('a[aria-current]');
    // A hidden nav (mobile) measures 0: nothing to sit under.
    if (!link || link.offsetWidth === 0) {
      indicator.removeAttribute('data-visible');
      return;
    }
    indicator.style.setProperty('--indicator-x', `${link.offsetLeft}px`);
    indicator.style.setProperty('--indicator-w', `${link.offsetWidth}px`);
    indicator.toggleAttribute('data-visible', true);
    // The first placement jumps into position; only later moves slide.
    if (!indicator.hasAttribute('data-ready')) {
      requestAnimationFrame(() => {
        indicator.toggleAttribute('data-ready', true);
      });
    }
  };

  nav.addEventListener('pointerover', ({ target }) => {
    if (target instanceof Element) {
      const link = target.closest<HTMLElement>('a');
      if (link) place(link);
    }
  });
  nav.addEventListener('pointerleave', () => {
    place();
  });

  new MutationObserver(() => {
    place();
  }).observe(nav, {
    subtree: true,
    attributeFilter: ['aria-current'],
  });
  // Font loading and breakpoint changes resize the links.
  new ResizeObserver(() => {
    place();
  }).observe(nav);
  place();
}

// Without an import or export the file is a global script and its top-level names collide.
export {};
