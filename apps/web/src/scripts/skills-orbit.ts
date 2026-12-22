// The build computes chip positions and arc sweeps into data-* attributes; CSSOM turns them into
// custom properties because the CSP forbids style attributes.

function setFromData(el: HTMLElement, key: string, unit: string): void {
  const value = Number(el.dataset[key]);
  if (Number.isFinite(value)) el.style.setProperty(`--${key}`, `${value}${unit}`);
}

const section = document.querySelector<HTMLElement>('[data-skills]');

if (section) {
  for (const anchor of section.querySelectorAll<HTMLElement>('[data-x][data-y]')) {
    setFromData(anchor, 'x', '%');
    setFromData(anchor, 'y', '%');
  }
  for (const ring of section.querySelectorAll<HTMLElement>('[data-sweep]')) {
    setFromData(ring, 'sweep', 'deg');
  }
  section.toggleAttribute('data-placed', true);

  // The orbit spins only while on screen, so off-screen chips cost nothing.
  new IntersectionObserver((entries) => {
    for (const entry of entries) section.toggleAttribute('data-live', entry.isIntersecting);
  }).observe(section);
}

// Without an import or export the file is a global script and its top-level names collide.
export {};
