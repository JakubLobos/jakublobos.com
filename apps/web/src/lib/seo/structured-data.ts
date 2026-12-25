/** What the structured data says about the site's owner. */
export interface PersonFacts {
  readonly name: string;
  readonly alternateNames: readonly string[];
  readonly jobTitle: string;
  readonly description: string;
  readonly city: string;
  /** ISO 3166-1 alpha-2. */
  readonly countryCode: string;
  readonly employer: { readonly name: string; readonly url: string };
  readonly knowsAbout: readonly string[];
  /** BCP 47 codes. */
  readonly knowsLanguage: readonly string[];
  readonly sameAs: readonly string[];
}

export interface StructuredDataInput {
  /** The site root, e.g. `https://jakublobos.com/`. */
  readonly siteUrl: string;
  readonly siteName: string;
  /** BCP 47 codes of every language the site is published in. */
  readonly siteLanguages: readonly string[];
  readonly person: PersonFacts;
  /** Only the home page, in each locale, is a profile of the person. */
  readonly profilePage?: { readonly url: string; readonly name: string; readonly language: string };
}

type JsonLdNode = Readonly<Record<string, unknown>>;

/**
 * One schema.org graph per page. The WebSite and Person ids are the same on every page and in
 * every locale, so search engines see one site and one person rather than one per URL.
 */
export function structuredData(input: StructuredDataInput): JsonLdNode {
  const { siteUrl, person, profilePage } = input;
  const websiteId = `${siteUrl}#website`;
  const personId = `${siteUrl}#person`;

  const website: JsonLdNode = {
    '@type': 'WebSite',
    '@id': websiteId,
    url: siteUrl,
    name: input.siteName,
    alternateName: person.alternateNames,
    inLanguage: input.siteLanguages,
  };

  // No email or phone: they stay visible links only (the phone is behind a bot check, ADR-0015).
  const personNode: JsonLdNode = {
    '@type': 'Person',
    '@id': personId,
    url: siteUrl,
    name: person.name,
    alternateName: person.alternateNames,
    jobTitle: person.jobTitle,
    description: person.description,
    address: {
      '@type': 'PostalAddress',
      addressLocality: person.city,
      addressCountry: person.countryCode,
    },
    worksFor: { '@type': 'Organization', name: person.employer.name, url: person.employer.url },
    knowsAbout: person.knowsAbout,
    knowsLanguage: person.knowsLanguage,
    sameAs: person.sameAs,
  };

  const graph: JsonLdNode[] = [website, personNode];
  if (profilePage) {
    graph.push({
      '@type': 'ProfilePage',
      '@id': `${profilePage.url}#profile`,
      url: profilePage.url,
      name: profilePage.name,
      inLanguage: profilePage.language,
      isPartOf: { '@id': websiteId },
      mainEntity: { '@id': personId },
    });
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}

/** JSON for an inline `<script>`: escaping `<` keeps a stray "</script>" from closing the tag. */
export function serializeJsonLd(data: JsonLdNode): string {
  return JSON.stringify(data).replaceAll('<', String.raw`\u003c`);
}
