import { defineMessages } from '../t.ts';

// `label` is upper-cased here, not in CSS, so Polish keeps its exact letters (.mono-label).

export const cookies = defineMessages({
  en: {
    region: 'Cookie consent',
    label: 'COOKIES',
    text: 'This site uses a few cookies to remember your preferences and understand how it’s used. Nothing is sold or used for advertising.',
    privacy: 'Privacy policy',
    accept: 'Accept',
    essentialOnly: 'Only essential',
  },
  pl: {
    region: 'Zgoda na pliki cookie',
    label: 'COOKIES',
    text: 'Ta strona używa kilku plików cookie, aby zapamiętać Twoje preferencje i zrozumieć, jak jest używana. Nic nie jest sprzedawane ani używane do reklam.',
    privacy: 'Polityka prywatności',
    accept: 'Akceptuję',
    essentialOnly: 'Tylko niezbędne',
  },
});
