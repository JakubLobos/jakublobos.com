import { describe, expect, it } from 'vitest';
import { serializeJsonLd, structuredData, type StructuredDataInput } from './structured-data.ts';

const SITE = 'https://example.com/';

const input: StructuredDataInput = {
  siteUrl: SITE,
  siteName: 'Ada Łęcka',
  siteLanguages: ['en', 'pl'],
  person: {
    name: 'Ada Łęcka',
    alternateNames: ['Ada Lecka'],
    jobTitle: 'Software Engineer',
    description: 'Builds web apps.',
    city: 'Kraków',
    countryCode: 'PL',
    employer: { name: 'Acme', url: 'https://acme.example/' },
    knowsAbout: ['React', 'TypeScript'],
    knowsLanguage: ['pl', 'en'],
    sameAs: ['https://github.com/example'],
  },
};

function nodes(data: Readonly<Record<string, unknown>>): Record<string, unknown>[] {
  const graph = data['@graph'];
  if (!Array.isArray(graph)) throw new Error('no @graph');
  return graph.filter(
    (node): node is Record<string, unknown> => typeof node === 'object' && node !== null,
  );
}

function node(data: Readonly<Record<string, unknown>>, type: string): Record<string, unknown> {
  const found = nodes(data).find((entry) => entry['@type'] === type);
  if (found === undefined) throw new Error(`no ${type} node`);
  return found;
}

describe('structuredData', () => {
  it('describes one site and one person, both identified from the site root', () => {
    const data = structuredData(input);
    expect(data['@context']).toBe('https://schema.org');
    expect(node(data, 'WebSite')).toMatchObject({
      '@id': `${SITE}#website`,
      url: SITE,
      name: 'Ada Łęcka',
      alternateName: ['Ada Lecka'],
      inLanguage: ['en', 'pl'],
    });
    expect(node(data, 'Person')).toMatchObject({
      '@id': `${SITE}#person`,
      url: SITE,
      name: 'Ada Łęcka',
      alternateName: ['Ada Lecka'],
      jobTitle: 'Software Engineer',
      address: { '@type': 'PostalAddress', addressLocality: 'Kraków', addressCountry: 'PL' },
      worksFor: { '@type': 'Organization', name: 'Acme', url: 'https://acme.example/' },
      sameAs: ['https://github.com/example'],
    });
  });

  it('keeps contact details out of the person', () => {
    const person = node(structuredData(input), 'Person');
    expect(person).not.toHaveProperty('email');
    expect(person).not.toHaveProperty('telephone');
  });

  it('adds a profile page about the person only when asked to', () => {
    expect(nodes(structuredData(input)).map((entry) => entry['@type'])).toEqual([
      'WebSite',
      'Person',
    ]);

    const page = { url: `${SITE}pl`, name: 'Ada Łęcka — programistka', language: 'pl' };
    expect(node(structuredData({ ...input, profilePage: page }), 'ProfilePage')).toEqual({
      '@type': 'ProfilePage',
      '@id': `${SITE}pl#profile`,
      url: `${SITE}pl`,
      name: 'Ada Łęcka — programistka',
      inLanguage: 'pl',
      isPartOf: { '@id': `${SITE}#website` },
      mainEntity: { '@id': `${SITE}#person` },
    });
  });
});

describe('serializeJsonLd', () => {
  it('escapes "<" so the JSON cannot close its script tag', () => {
    const json = serializeJsonLd({ name: '</script><script>alert(1)</script>' });
    expect(json).not.toContain('<');
    expect(JSON.parse(json)).toEqual({ name: '</script><script>alert(1)</script>' });
  });
});
