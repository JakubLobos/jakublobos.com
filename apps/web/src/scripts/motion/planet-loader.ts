// Loads the planet engine near the first planet, only with WebGL2 and motion allowed; otherwise
// the static image is the planet.
const hosts = document.querySelectorAll('[data-planet]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function load(): void {
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      import('./planet.ts')
        .then(({ startPlanets }) => startPlanets())
        .catch(() => {
          // A failed chunk load leaves the static images in place.
        });
    },
    { rootMargin: '100% 0px' },
  );
  for (const host of hosts) io.observe(host);
}

if (hosts.length > 0 && 'WebGL2RenderingContext' in window) {
  if (reduced.matches) {
    reduced.addEventListener('change', load, { once: true });
  } else {
    load();
  }
}
