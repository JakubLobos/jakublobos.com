import { defineMessages } from '../t.ts';

export const common = defineMessages({
  en: {
    siteName: 'Jakub Łobos',
    skipToContent: 'Skip to content',
    mainNavigation: 'Main',
    menu: 'Menu',
    // D-36: activating an email link copies the address.
    copyEmail: {
      tag: 'Copied!',
      announced: 'Email address copied',
      description: 'Copies the address',
    },
    // Accessible names for page sections (landmarks and nav items).
    sections: {
      hero: 'Introduction',
      experience: 'Experience',
      skills: 'Skills',
      guestbook: 'Guestbook',
      contact: 'Contact',
    },
  },
  pl: {
    siteName: 'Jakub Łobos',
    skipToContent: 'Przejdź do treści',
    mainNavigation: 'Główna',
    menu: 'Menu',
    copyEmail: {
      tag: 'Skopiowano!',
      announced: 'Adres e-mail skopiowany',
      description: 'Kopiuje adres',
    },
    sections: {
      hero: 'Wprowadzenie',
      experience: 'Doświadczenie',
      skills: 'Umiejętności',
      guestbook: 'Księga gości',
      contact: 'Kontakt',
    },
  },
});
