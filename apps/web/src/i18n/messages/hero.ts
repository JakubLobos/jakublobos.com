import { defineMessages } from '../t.ts';

// `arc` is the title as it is set on the arc: one line on desktop, two on phones.
export const hero = defineMessages({
  en: {
    title: 'Engineering centered around the user',
    arc: { first: 'Engineering centered', second: 'around the user' },
    focus: 'Web applications',
    contact: 'Reach me out',
    resumeLabel: 'Resume',
    resume: 'Get my resume',
    resumeStatus: {
      busy: 'Checking that you are human…',
      done: 'Resume downloaded.',
      failed: 'The resume could not be downloaded. Please try again.',
      rateLimited: 'Too many attempts. Please try again in a few minutes.',
      unavailable: 'The resume is unavailable right now. Please email me instead.',
    },
    resumeNoScript: 'Enable JavaScript to download my resume, or email',
  },
  pl: {
    title: 'Inżynieria skupiona wokół użytkownika',
    arc: { first: 'Inżynieria skupiona', second: 'wokół użytkownika' },
    focus: 'Aplikacje webowe',
    contact: 'Napisz do mnie',
    resumeLabel: 'CV',
    resume: 'Pobierz moje CV',
    resumeStatus: {
      busy: 'Sprawdzam, czy jesteś człowiekiem…',
      done: 'CV zostało pobrane.',
      failed: 'Nie udało się pobrać CV. Spróbuj ponownie.',
      rateLimited: 'Zbyt wiele prób. Spróbuj ponownie za kilka minut.',
      unavailable: 'CV jest chwilowo niedostępne. Napisz do mnie e-mailem.',
    },
    resumeNoScript: 'Włącz JavaScript, aby pobrać CV, albo napisz na adres',
  },
});
