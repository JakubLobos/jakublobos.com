import { defineMessages } from '../t.ts';

// PL is a draft for owner review.
export const experience = defineMessages({
  en: {
    title: 'Where I work',
    // The non-breaking space keeps a lone “I” from ending the first line.
    lead: 'I’m Jakub Łobos, a software engineer in Kraków. Here are the products I\u00A0build, and the parts of them I’m proudest of.',
    link: {
      webApp: 'Web app code',
      uiLibrary: 'UI library code',
    },
  },
  pl: {
    title: 'Gdzie pracuję',
    lead: 'Jestem Jakub Łobos, programista z Krakowa. Oto produkty, które tworzę, i ich części, z których jestem najbardziej dumny.',
    link: {
      webApp: 'Kod aplikacji webowej',
      uiLibrary: 'Kod biblioteki UI',
    },
  },
});
