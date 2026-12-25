import { defineMessages } from '../t.ts';

export const seo = defineMessages({
  en: {
    // Alt texts of the two English-only share images: the animated GIF and its still fallback.
    og: {
      animatedAlt:
        'Jakub Łobos: an animated card over a planet’s horizon at dawn. “Engineering centered around the user” and “Hire someone who can shape it” give way to “Your idea needs shaping.” A glowing shape then turns into a button, a switch, a cursor and a chat bubble before the title returns.',
      staticAlt:
        'Jakub Łobos: “Engineering centered around the user” arched over a planet’s horizon at dawn, with “Hire someone who can shape it” below',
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
      animatedAlt:
        'Jakub Łobos: animowana karta nad horyzontem planety o świcie. Hasła „Engineering centered around the user” i „Hire someone who can shape it” ustępują miejsca hasłu „Your idea needs shaping.” Świecący kształt zmienia się potem w przycisk, przełącznik, kursor i dymek czatu, a na koniec wraca tytuł.',
      staticAlt:
        'Jakub Łobos: napis „Engineering centered around the user” wygięty w łuk nad horyzontem planety o świcie, a pod nim „Hire someone who can shape it”',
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
