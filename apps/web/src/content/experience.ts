import type { Locale } from '@portfolio/contracts';
import type { ShapeKey } from '../lib/blob/shapes.ts';
import { polishDeep } from '../lib/pl-typography.ts';

interface FeatureCopy {
  title: string;
  description: string;
  tags: readonly string[];
}

/** Labels come from i18n/messages/experience.ts, keyed by this kind. */
export type RepoLinkKind = 'webApp' | 'uiLibrary';

export interface RepoLink {
  kind: RepoLinkKind;
  href: string;
}

export interface ExperienceFeature {
  /** The blob takes this shape while the feature is the one in view. */
  shape: ShapeKey;
  copy: Record<Locale, FeatureCopy>;
  links?: readonly RepoLink[];
}

interface ChapterCopy {
  /** Upper-cased here: the mono date is rendered as given. */
  date: string;
  role: string;
  summary: string;
}

export interface ExperienceChapter {
  id: string;
  /** Organisation names are proper nouns, so they are not localized. */
  name: string;
  site: { label: string; href: string };
  copy: Record<Locale, ChapterCopy>;
  /** Shown under the chapter summary. */
  links?: readonly RepoLink[];
  features: readonly ExperienceFeature[];
}

// Owner-confirmed short copy (redesign, 2026-12-21). PL is a draft for owner review.
const chapters: readonly ExperienceChapter[] = [
  {
    id: 'archon',
    name: 'Archon',
    site: { label: 'archon.pl', href: 'https://archon.pl/' },
    copy: {
      en: {
        date: '2026 — NOW',
        role: 'Software Engineer',
        summary:
          'A Polish architecture studio selling ready-made house plans online. I handle UI/UX design and develop its legacy Ruby on Rails platform.',
      },
      pl: {
        date: '2026 — OBECNIE',
        role: 'Software Engineer',
        summary:
          'Polska pracownia architektoniczna, która sprzedaje gotowe projekty domów online. Odpowiadam za projektowanie UI/UX i rozwijam jej starszą platformę w Ruby on Rails.',
      },
    },
    features: [
      {
        shape: 'uiux',
        copy: {
          en: {
            title: 'UI/UX design',
            description: 'Designing interfaces and user flows for the company’s web platform.',
            tags: ['UI/UX'],
          },
          pl: {
            title: 'Projektowanie UI/UX',
            description: 'Projektuję interfejsy i ścieżki użytkownika dla firmowej platformy.',
            tags: ['UI/UX'],
          },
        },
      },
      {
        shape: 'rails',
        copy: {
          en: {
            title: 'E-commerce platform',
            description:
              'Developing the Ruby on Rails platform behind the online house plan catalog and sales.',
            tags: ['Ruby on Rails', 'E-commerce'],
          },
          pl: {
            title: 'Platforma e-commerce',
            description:
              'Rozwijam platformę w Ruby on Rails, na której działa katalog i sprzedaż projektów domów online.',
            tags: ['Ruby on Rails', 'E-commerce'],
          },
        },
      },
    ],
  },
  {
    id: 'vitresoft',
    name: 'Vitresoft',
    site: { label: 'craftserve.com', href: 'https://craftserve.com/' },
    copy: {
      en: {
        date: '2023 — 2026',
        role: 'Software Engineer',
        summary:
          'One of Poland’s largest game-server hosts. I co-built its new platform before launch and then owned the frontend as its only frontend developer.',
      },
      pl: {
        date: '2023 — 2026',
        role: 'Software Engineer',
        summary:
          'Jeden z największych polskich hostingów serwerów gier. Współtworzyłem nową platformę przed jej startem, a potem odpowiadałem za frontend jako jedyny programista frontendu.',
      },
    },
    features: [
      {
        shape: 'panel',
        copy: {
          en: {
            title: 'Hosting control panel',
            description:
              'Configure, buy and upgrade servers, manage files and follow the live console, all in the browser.',
            tags: ['React', 'TypeScript', 'gRPC'],
          },
          pl: {
            title: 'Panel hostingu',
            description:
              'Konfiguracja, zakup i rozbudowa serwerów, zarządzanie plikami i konsola na żywo, wszystko w przeglądarce.',
            tags: ['React', 'TypeScript', 'gRPC'],
          },
        },
      },
      {
        shape: 'shop',
        copy: {
          en: {
            title: 'Item shop builder',
            description:
              'Lets server admins open their own item shops. Co-built from scratch with the backend team.',
            tags: ['React', 'TypeScript'],
          },
          pl: {
            title: 'Kreator sklepów',
            description:
              'Pozwala administratorom serwerów otwierać własne sklepy z przedmiotami. Zbudowany od zera razem z zespołem backendu.',
            tags: ['React', 'TypeScript'],
          },
        },
      },
      {
        shape: 'ab',
        copy: {
          en: {
            title: 'Data-driven UX',
            description:
              'I owned UI/UX decisions and A/B-tested them, keeping the variants that improved experience and sales.',
            tags: ['A/B Testing', 'UX'],
          },
          pl: {
            title: 'UX oparty na danych',
            description:
              'Odpowiadałem za decyzje UI/UX i sprawdzałem je testami A/B, zostawiając warianty, które poprawiały doświadczenie i sprzedaż.',
            tags: ['Testy A/B', 'UX'],
          },
        },
      },
      {
        shape: 'live',
        copy: {
          en: {
            title: 'Gaming event web apps',
            description: 'Web apps for Polish gaming events with popular content creators.',
            tags: ['React', 'Astro'],
          },
          pl: {
            title: 'Aplikacje na eventy',
            description:
              'Aplikacje webowe na polskie wydarzenia gamingowe z popularnymi twórcami internetowymi.',
            tags: ['React', 'Astro'],
          },
        },
      },
    ],
  },
  {
    id: 'peryskop',
    name: 'Fundacja Peryskop',
    site: { label: 'fundacjaperyskop.org', href: 'https://fundacjaperyskop.org/' },
    copy: {
      en: {
        date: '2023 — NOW',
        role: 'Software Engineer',
        summary:
          'Free online psychological support. I joined as the only developer and grew a form tool into a platform for delivering help.',
      },
      pl: {
        date: '2023 — OBECNIE',
        role: 'Software Engineer',
        summary:
          'Bezpłatne wsparcie psychologiczne online. Dołączyłem jako jedyny programista i rozwinąłem narzędzie do formularzy w platformę do udzielania pomocy.',
      },
    },
    links: [
      { kind: 'webApp', href: 'https://github.com/fundacja-peryskop/MentalHealthCharity-front-v2' },
    ],
    features: [
      {
        shape: 'chat',
        copy: {
          en: {
            title: 'Real-time support chat',
            description: 'A custom WebSocket chat connecting help seekers, volunteers and admins.',
            tags: ['WebSocket', 'React'],
          },
          pl: {
            title: 'Czat wsparcia na żywo',
            description:
              'Dedykowany czat na WebSocketach, który łączy osoby szukające pomocy, wolontariuszy i administratorów.',
            tags: ['WebSocket', 'React'],
          },
        },
      },
      {
        shape: 'match',
        copy: {
          en: {
            title: 'Shared UI library',
            description:
              'I designed the app’s UI and built one Tamagui component library that powers both the web app and the React Native app.',
            tags: ['Tamagui', 'React Native'],
          },
          pl: {
            title: 'Wspólna biblioteka UI',
            description:
              'Zaprojektowałem interfejs aplikacji i zbudowałem jedną bibliotekę komponentów w Tamagui, na której działa zarówno aplikacja webowa, jak i aplikacja React Native.',
            tags: ['Tamagui', 'React Native'],
          },
        },
        links: [{ kind: 'uiLibrary', href: 'https://github.com/fundacja-peryskop/ui' }],
      },
      {
        shape: 'pair',
        copy: {
          en: {
            title: 'Conversation management',
            description:
              'Pairs people seeking help with volunteers and gives admins an intuitive way to manage chats. Admins can moderate conversations, review reports and much more.',
            tags: ['React', 'TypeScript'],
          },
          pl: {
            title: 'Zarządzanie rozmowami',
            description:
              'Łączy osoby szukające pomocy z wolontariuszami i pozwala zarządzać czatami administratorom w intuicyjny sposób. Administrator ma możliwość moderacji rozmów, przeglądania zgłoszeń i wiele innych funkcji.',
            tags: ['React', 'TypeScript'],
          },
        },
      },
      {
        shape: 'form',
        copy: {
          en: {
            title: 'Forms & access control',
            description: 'Authorization, roles and forms designed for people who aren’t technical.',
            tags: ['React', 'Access control'],
          },
          pl: {
            title: 'Formularze i dostęp',
            description: 'Autoryzacja, role i formularze zaprojektowane dla osób nietechnicznych.',
            tags: ['React', 'Kontrola dostępu'],
          },
        },
      },
    ],
  },
  {
    id: 'wsb-nlu',
    name: 'WSB-NLU',
    site: { label: 'wsb-nlu.edu.pl', href: 'https://wsb-nlu.edu.pl/' },
    copy: {
      en: {
        date: '2023 — 2027',
        role: 'B.Eng. in Computer Science',
        summary: 'Part-time studies in Nowy Sącz, alongside work.',
      },
      pl: {
        date: '2023 — 2027',
        role: 'Studia inżynierskie, informatyka',
        summary: 'Studia zaoczne w Nowym Sączu, równolegle z pracą.',
      },
    },
    features: [
      {
        shape: 'secure',
        copy: {
          en: {
            title: 'Cybersecurity specialization',
            description: 'Learning how to build software that keeps people and their data safe.',
            tags: ['Security'],
          },
          pl: {
            title: 'Specjalizacja: cyberbezpieczeństwo',
            description: 'Uczę się tworzyć oprogramowanie, które chroni ludzi i ich dane.',
            tags: ['Bezpieczeństwo'],
          },
        },
      },
    ],
  },
];

export const experience: readonly ExperienceChapter[] = chapters.map((chapter) => ({
  ...chapter,
  copy: { ...chapter.copy, pl: polishDeep(chapter.copy.pl) },
  features: chapter.features.map((feature) => ({
    ...feature,
    copy: { ...feature.copy, pl: polishDeep(feature.copy.pl) },
  })),
}));
