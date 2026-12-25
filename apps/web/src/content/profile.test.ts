import { describe, expect, it } from 'vitest';
import { experience } from './experience.ts';
import { profile } from './profile.ts';

describe('profile', () => {
  it('names as employer an organisation the experience section shows as current', () => {
    const chapter = experience.find((entry) => entry.site.href === profile.employer.url);
    expect(chapter?.name).toBe(profile.employer.name);
    expect(chapter?.copy.en.date).toMatch(/NOW$/);
  });
});
