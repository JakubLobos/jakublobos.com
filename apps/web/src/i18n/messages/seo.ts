import { defineMessages } from '../t.ts';

export const seo = defineMessages({
  en: {
    // Alt text of the shared, English-only animated share image (T-095).
    og: {
      alt: 'Jakub Łobos: an animated card that turns from “Websites with personality.” into “Open to work!”',
    },
    // The structured data's description of the person (lib/seo/structured-data.ts).
    person: {
      description:
        'Software engineer in Kraków, Poland, building web apps with React and TypeScript and designing them in Figma.',
    },
    home: {
      title: 'Jakub Łobos — Software Engineer in Kraków, Poland',
      description:
        'Jakub Łobos builds web apps with React and TypeScript and designs them in Figma. See the experience and skills, or send a message.',
    },
    privacy: {
      title: 'Privacy policy — Jakub Łobos',
      description:
        'How jakublobos.com handles your data: the guestbook, the contact form, cookies and analytics.',
    },
    notFound: {
      title: 'Page not found — Jakub Łobos',
      description: 'This page does not exist. Head back to the portfolio of Jakub Łobos.',
    },
  },
  pl: {
    og: {
      alt: 'Jakub Łobos: animowana karta, która zmienia hasło „Websites with personality.” na „Open to work!”',
    },
    person: {
      description:
        'Programista i Software Engineer z Krakowa. Tworzy aplikacje webowe w React i TypeScript i projektuje je w Figmie.',
    },
    home: {
      title: 'Jakub Łobos — programista i Software Engineer z Krakowa',
      description:
        'Jakub Łobos tworzy aplikacje webowe w React i TypeScript i projektuje je w Figmie. Zobacz doświadczenie i umiejętności albo napisz wiadomość.',
    },
    privacy: {
      title: 'Polityka prywatności — Jakub Łobos',
      description:
        'Jak jakublobos.com przetwarza Twoje dane: księga gości, formularz kontaktowy, pliki cookie i analityka.',
    },
    notFound: {
      title: 'Nie znaleziono strony — Jakub Łobos',
      description: 'Ta strona nie istnieje. Wróć do portfolio Jakuba Łobosa.',
    },
  },
});

/**
 * The pages that carry a title and description; `og` is the share image's own text and `person`
 * the structured data's.
 */
export type SeoKey = Exclude<keyof ReturnType<typeof seo>, 'og' | 'person'>;
