/**
 * Picks the feature in view of each experience chapter: the last one whose centre has passed 62 %
 * of the viewport height (the prototype's line). The chapter's stage slot takes that feature's
 * shape; CSS fades the other features. Before the first feature passes, the stage shows the plain
 * blob.
 */
interface Chapter {
  slot: HTMLElement | null;
  features: readonly HTMLElement[];
  passed: Set<Element>;
}

const section = document.querySelector<HTMLElement>('[data-experience]');

if (section) {
  const chapters: Chapter[] = [...section.querySelectorAll<HTMLElement>('[data-chapter]')].map(
    (el) => ({
      slot: el.querySelector<HTMLElement>('.stage [data-slot]'),
      features: [...el.querySelectorAll<HTMLElement>('[data-feature]')],
      passed: new Set(),
    }),
  );
  const chapterOf = new Map<Element, Chapter>();
  for (const chapter of chapters) {
    for (const feature of chapter.features) chapterOf.set(feature, chapter);
  }

  const apply = (chapter: Chapter): void => {
    const active = chapter.features.findLastIndex((f) => chapter.passed.has(f));
    chapter.features.forEach((feature, i) => {
      feature.toggleAttribute('data-current', i === active);
    });
    chapter.slot?.setAttribute('data-active', chapter.features[active]?.dataset.feature ?? 'blob');
  };

  // The root reaches far above the viewport and ends at the 62 % line, so "half of the feature
  // is inside the root" means "its centre has passed the line", with no layout reads.
  const observer = new IntersectionObserver(
    (entries) => {
      const changed = new Set<Chapter>();
      for (const entry of entries) {
        const chapter = chapterOf.get(entry.target);
        if (!chapter) continue;
        if (entry.intersectionRatio >= 0.5) chapter.passed.add(entry.target);
        else chapter.passed.delete(entry.target);
        changed.add(chapter);
      }
      for (const chapter of changed) apply(chapter);
    },
    { rootMargin: '1000% 0px -38% 0px', threshold: 0.5 },
  );
  for (const feature of chapterOf.keys()) observer.observe(feature);
  section.dataset.enhanced = '';
}
