// Fetches the blob engine only when the first blob comes within a screen of the viewport, so it
// never counts against the first paint. Without WebGL2, or in forced-colours mode, the static
// placeholders stay.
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
