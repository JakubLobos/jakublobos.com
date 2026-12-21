// Loads the engine only near the first blob, so it never counts against the first paint.
const blobs = document.querySelectorAll('[data-slot], canvas[data-blob]');

if (
  blobs.length > 0 &&
  'WebGL2RenderingContext' in window &&
  !matchMedia('(forced-colors: active)').matches
) {
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      import('./blob.ts')
        .then(({ startBlobs }) => {
          startBlobs();
        })
        .catch(() => {
          // A failed chunk load leaves the placeholders in place.
        });
    },
    { rootMargin: '100% 0px' },
  );
  for (const blob of blobs) io.observe(blob);
}
