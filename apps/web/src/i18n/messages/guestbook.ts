import { defineMessages } from '../t.ts';

// PL is a draft pending owner review (D-02). The eyebrow and labels are upper-cased here, not via
// CSS. `{n}` is replaced at runtime (lib/guestbook-form.ts).
export const guestbook = defineMessages({
  en: {
    title: 'I love connecting people through the power of frontend',
    lastVisitor: 'THE LAST VISITOR SAID',
    loading: 'Loading the latest mark…',
    empty: 'No marks yet. Be the first to leave one!',
    loadError: 'Couldn’t load the latest mark right now.',
    retry: 'Try again',
    form: {
      label: 'Your message',
      tag: 'NOTE',
      placeholder: 'Leave your mark for the next visitor…',
      paintLegend: 'Pick your paint',
      submit: 'Leave a mark',
      sending: 'Sending…',
      honeypot: 'Leave empty',
      notice:
        'Your message is reviewed automatically by AI before it appears. Please don’t include personal details.',
      privacy: 'Privacy policy',
      needsScript: 'Leaving a mark needs JavaScript.',
      charsLeft: '{n} characters left',
      limitReached: 'Character limit reached',
    },
    paint: {
      red: 'Blush',
      coral: 'Peach',
      yellow: 'Mint',
      purple: 'Ink',
      violet: 'Lavender',
      blue: 'Sky',
    },
    fieldErrors: {
      required: 'Write a message first.',
      empty: 'Write a message first.',
      invalid: 'That message couldn’t be read. Please try again.',
      too_long: 'Please keep it to 120 characters.',
      invalid_characters: 'Some characters aren’t allowed. Please use plain text.',
      links_not_allowed: 'Links aren’t allowed here. Please leave a plain message.',
      contact_info_not_allowed: 'Please don’t include emails or phone numbers.',
    },
    submitErrors: {
      rateLimited: 'You’ve left a few marks already. Try again in a few minutes.',
      retry: 'Couldn’t send that right now. Please try again in a moment.',
    },
    // The inline review status under the quote (ADR-0017). `note` is the mono line; reasons are
    // deliberately vague. Only `approved` may promise that the note greets the next visitor.
    status: {
      checking: {
        note: 'IN REVIEW',
        detail: 'Your note is being checked. This usually takes a few seconds.',
      },
      approved: {
        note: 'LIVE · IT NOW GREETS THE NEXT VISITOR',
        detail: 'Your note passed review. Thanks for leaving a mark!',
      },
      rejected: {
        note: 'NOT PUBLISHED',
        reasons: {
          inappropriate: 'Your note didn’t pass review: it doesn’t fit the tone of this site.',
          off_topic: 'Your note didn’t pass review: it looks like a meme or isn’t about the site.',
          impersonation: 'Your note didn’t pass review: please don’t sign as the site’s author.',
          personal_data: 'Your note didn’t pass review: please leave out personal details.',
        },
      },
      superseded: {
        note: 'REPLACED · SOMEONE WAS A LITTLE FASTER',
        detail: 'A newer note arrived before yours was reviewed, and the newest one wins.',
      },
      slow: {
        note: 'STILL IN REVIEW',
        detail: 'This is taking longer than usual. If your note is approved, it will appear here.',
      },
      tryAgain: 'Try again',
      checkAgain: 'Check again',
    },
  },
  pl: {
    title: 'Uwielbiam łączyć ludzi siłą frontendu',
    lastVisitor: 'OSTATNI GOŚĆ NAPISAŁ',
    loading: 'Wczytuję najnowszy wpis…',
    empty: 'Nie ma jeszcze wpisów. Zostaw pierwszy!',
    loadError: 'Nie udało się teraz wczytać najnowszego wpisu.',
    retry: 'Spróbuj ponownie',
    form: {
      label: 'Twoja wiadomość',
      tag: 'WPIS',
      placeholder: 'Zostaw ślad dla kolejnego gościa…',
      paintLegend: 'Wybierz kolor farby',
      submit: 'Zostaw ślad',
      sending: 'Wysyłanie…',
      honeypot: 'Zostaw puste',
      notice:
        'Twój wpis jest automatycznie sprawdzany przez AI, zanim się pojawi. Nie podawaj danych osobowych.',
      privacy: 'Polityka prywatności',
      needsScript: 'Zostawienie śladu wymaga JavaScriptu.',
      charsLeft: 'Zostało znaków: {n}',
      limitReached: 'Osiągnięto limit znaków',
    },
    paint: {
      red: 'Pudrowy róż',
      coral: 'Brzoskwiniowy',
      yellow: 'Miętowy',
      purple: 'Atramentowy',
      violet: 'Lawendowy',
      blue: 'Błękitny',
    },
    fieldErrors: {
      required: 'Najpierw napisz wiadomość.',
      empty: 'Najpierw napisz wiadomość.',
      invalid: 'Nie udało się odczytać wiadomości. Spróbuj ponownie.',
      too_long: 'Zmieść się w 120 znakach.',
      invalid_characters: 'Niektóre znaki są niedozwolone. Użyj zwykłego tekstu.',
      links_not_allowed: 'Linki są tu niedozwolone. Zostaw zwykłą wiadomość.',
      contact_info_not_allowed: 'Nie podawaj adresów e-mail ani numerów telefonu.',
    },
    submitErrors: {
      rateLimited: 'Zostawiono już kilka wpisów. Spróbuj ponownie za kilka minut.',
      retry: 'Nie udało się teraz wysłać wiadomości. Spróbuj ponownie za chwilę.',
    },
    status: {
      checking: {
        note: 'W WERYFIKACJI',
        detail: 'Sprawdzam Twój wpis. Zwykle zajmuje to kilka sekund.',
      },
      approved: {
        note: 'JUŻ NA STRONIE · WITA KOLEJNEGO GOŚCIA',
        detail: 'Twój wpis przeszedł weryfikację. Dzięki, że zostawiasz ślad!',
      },
      rejected: {
        note: 'NIEOPUBLIKOWANY',
        reasons: {
          inappropriate:
            'Twój wpis nie przeszedł weryfikacji: nie pasuje do charakteru tej strony.',
          off_topic:
            'Twój wpis nie przeszedł weryfikacji: wygląda na mema albo nie jest o tej stronie.',
          impersonation: 'Twój wpis nie przeszedł weryfikacji: nie podpisuj się jako autor strony.',
          personal_data: 'Twój wpis nie przeszedł weryfikacji: pomiń dane osobowe.',
        },
      },
      superseded: {
        note: 'ZASTĄPIONY · KTOŚ BYŁ ODROBINĘ SZYBSZY',
        detail: 'Zanim Twój wpis został sprawdzony, pojawił się nowszy, a wygrywa najnowszy.',
      },
      slow: {
        note: 'WCIĄŻ W WERYFIKACJI',
        detail:
          'To trwa dłużej niż zwykle. Jeśli Twój wpis zostanie zatwierdzony, pojawi się tutaj.',
      },
      tryAgain: 'Spróbuj ponownie',
      checkAgain: 'Sprawdź ponownie',
    },
  },
});
