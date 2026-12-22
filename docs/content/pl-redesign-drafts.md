# Polish redesign drafts

Hand-written, not generated: `tools/i18n/export-copy.ts` regenerates `pl-copy-review.md` but never touches this file.

## Redesign drafts (2026-12)

Every Polish string the redesign introduced or changed, taken from the message modules (`apps/web/src/i18n/messages/*`) and the experience content (`apps/web/src/content/experience.ts`) on the `redesign` branch, compared with `main` at 912b7fb before the redesign. All PL text is a draft for the owner's review (D-02); the arc title "Inżynieria skupiona wokół użytkownika" is the owner's own. Write fixes in the "Owner correction" column.

### `contact.ts`

| Key                      | EN                                                                          | PL draft                                                              | Owner correction |
| ------------------------ | --------------------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------- |
| `lead`                   | Have a project, a role or a question? Tell me about it and I’ll write back. | Masz projekt, ofertę pracy lub pytanie? Opowiedz mi o nim, a odpiszę. |                  |
| `details.label`          | Contact details                                                             | Dane kontaktowe                                                       |                  |
| `details.newTab`         | (opens in a new tab)                                                        | (otwiera się w nowej karcie)                                          |                  |
| `form.name.placeholder`  | Your name                                                                   | Twoje imię                                                            |                  |
| `form.email.placeholder` | Email address                                                               | Adres e-mail                                                          |                  |
| `form.retry`             | Try again                                                                   | Spróbuj ponownie                                                      |                  |
| `form.hint`              | Press ⌘/Ctrl + Enter to send                                                | Naciśnij ⌘/Ctrl + Enter, aby wysłać                                   |                  |

### `cookies.ts`

| Key     | EN      | PL draft | Owner correction |
| ------- | ------- | -------- | ---------------- |
| `label` | COOKIES | COOKIES  |                  |

### `experience.ts`

| Key              | EN                                                           | PL draft                                                                  | Owner correction |
| ---------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------- | ---------------- |
| `title`          | Where I work                                                 | Gdzie pracuję                                                             |                  |
| `lead`           | The products I build, and the parts of them I’m proudest of. | Produkty, które tworzę, i ich części, z których jestem najbardziej dumny. |                  |
| `link.webApp`    | Web app code                                                 | Kod aplikacji webowej                                                     |                  |
| `link.uiLibrary` | UI library code                                              | Kod biblioteki UI                                                         |                  |

### `footer.ts`

| Key         | EN                    | PL draft                     | Owner correction |
| ----------- | --------------------- | ---------------------------- | ---------------- |
| `location`  | Kraków, Poland        | Kraków, Polska               |                  |
| `languages` | Polish & English (B2) | polski i angielski (B2)      |                  |
| `privacy`   | Privacy policy        | Polityka prywatności         |                  |
| `source`    | Source code           | Kod źródłowy                 |                  |
| `newTab`    | (opens in a new tab)  | (otwiera się w nowej karcie) |                  |

### `guestbook.ts`

| Key                                     | EN                                                                               | PL draft                                                                            | Owner correction |
| --------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ---------------- |
| `form.tag`                              | NOTE                                                                             | WPIS                                                                                |                  |
| `form.privacy`                          | Privacy policy                                                                   | Polityka prywatności                                                                |                  |
| `paint.red`                             | Blush                                                                            | Pudrowy róż                                                                         |                  |
| `paint.coral`                           | Peach                                                                            | Brzoskwiniowy                                                                       |                  |
| `paint.yellow`                          | Mint                                                                             | Miętowy                                                                             |                  |
| `paint.purple`                          | Ink                                                                              | Atramentowy                                                                         |                  |
| `paint.violet`                          | Lavender                                                                         | Lawendowy                                                                           |                  |
| `paint.blue`                            | Sky                                                                              | Błękitny                                                                            |                  |
| `status.checking.note`                  | IN REVIEW                                                                        | W WERYFIKACJI                                                                       |                  |
| `status.checking.detail`                | Your note is being checked. This usually takes a few seconds.                    | Sprawdzam Twój wpis. Zwykle zajmuje to kilka sekund.                                |                  |
| `status.approved.note`                  | LIVE · IT NOW GREETS THE NEXT VISITOR                                            | JUŻ NA STRONIE · WITA KOLEJNEGO GOŚCIA                                              |                  |
| `status.approved.detail`                | Your note passed review. Thanks for leaving a mark!                              | Twój wpis przeszedł weryfikację. Dzięki, że zostawiasz ślad!                        |                  |
| `status.rejected.note`                  | NOT PUBLISHED                                                                    | NIEOPUBLIKOWANY                                                                     |                  |
| `status.rejected.reasons.inappropriate` | Your note didn’t pass review: it doesn’t fit the tone of this site.              | Twój wpis nie przeszedł weryfikacji: nie pasuje do charakteru tej strony.           |                  |
| `status.rejected.reasons.off_topic`     | Your note didn’t pass review: it looks like a meme or isn’t about the site.      | Twój wpis nie przeszedł weryfikacji: wygląda na mema albo nie jest o tej stronie.   |                  |
| `status.rejected.reasons.impersonation` | Your note didn’t pass review: please don’t sign as the site’s author.            | Twój wpis nie przeszedł weryfikacji: nie podpisuj się jako autor strony.            |                  |
| `status.rejected.reasons.personal_data` | Your note didn’t pass review: please leave out personal details.                 | Twój wpis nie przeszedł weryfikacji: pomiń dane osobowe.                            |                  |
| `status.superseded.note`                | REPLACED · SOMEONE WAS A LITTLE FASTER                                           | ZASTĄPIONY · KTOŚ BYŁ ODROBINĘ SZYBSZY                                              |                  |
| `status.superseded.detail`              | A newer note arrived before yours was reviewed, and the newest one wins.         | Zanim Twój wpis został sprawdzony, pojawił się nowszy, a wygrywa najnowszy.         |                  |
| `status.slow.note`                      | STILL IN REVIEW                                                                  | WCIĄŻ W WERYFIKACJI                                                                 |                  |
| `status.slow.detail`                    | This is taking longer than usual. If your note is approved, it will appear here. | To trwa dłużej niż zwykle. Jeśli Twój wpis zostanie zatwierdzony, pojawi się tutaj. |                  |
| `status.tryAgain`                       | Try again                                                                        | Spróbuj ponownie                                                                    |                  |
| `status.checkAgain`                     | Check again                                                                      | Sprawdź ponownie                                                                    |                  |

### `hero.ts`

| Key           | EN                                   | PL draft                              | Owner correction |
| ------------- | ------------------------------------ | ------------------------------------- | ---------------- |
| `title`       | Engineering centered around the user | Inżynieria skupiona wokół użytkownika |                  |
| `arc.first`   | Engineering centered                 | Inżynieria skupiona                   |                  |
| `arc.second`  | around the user                      | wokół użytkownika                     |                  |
| `focus`       | Web applications                     | Aplikacje webowe                      |                  |
| `resumeLabel` | Resume                               | CV                                    |                  |

### `intro.ts`

| Key     | EN                                                      | PL draft                                               | Owner correction |
| ------- | ------------------------------------------------------- | ------------------------------------------------------ | ---------------- |
| `title` | Every idea starts as a blob of decisions.               | Każdy pomysł zaczyna się jako kłębek decyzji.          |                  |
| `aside` | Someone has to shape it into a solution. That’s my job. | Ktoś musi nadać mu kształt rozwiązania. To moja praca. |                  |

### `not-found.ts`

| Key          | EN                | PL draft                  | Owner correction |
| ------------ | ----------------- | ------------------------- | ---------------- |
| `eyebrow`    | 404 · NOT FOUND   | 404 · NIE ZNALEZIONO      |                  |
| `experience` | See my experience | Zobacz moje doświadczenie |                  |

### `privacy.ts`

| Key                            | EN                                                                                                                                                                                                                                                                                                                                            | PL draft                                                                                                                                                                                                                                                                                                                                               | Owner correction |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- |
| `sections.2.blocks.0.text`     | The first four entries are strictly necessary and used without your consent; the rest need it. Choose “Only essential” and nothing else is stored. You can change your choice at any time with “Cookie settings” in the footer; withdrawing consent stops Google Analytics, removes its cookies, and switches PostHog to cookieless counting. | Cztery pierwsze wpisy są niezbędne i używane bez Twojej zgody; pozostałe wymagają zgody. Jeśli wybierzesz „Tylko niezbędne”, nic więcej nie jest zapisywane. Wybór możesz zmienić w dowolnej chwili przez „Ustawienia cookies” w stopce; wycofanie zgody zatrzymuje Google Analytics, usuwa jego cookies i przełącza PostHog na zliczanie bez cookies. |                  |
| `sections.2.blocks.1.rows.3.0` | jl-theme (local storage)                                                                                                                                                                                                                                                                                                                      | jl-theme (local storage)                                                                                                                                                                                                                                                                                                                               |                  |
| `sections.2.blocks.1.rows.3.1` | Your light or dark theme choice                                                                                                                                                                                                                                                                                                               | Wybrany przez Ciebie motyw: jasny lub ciemny                                                                                                                                                                                                                                                                                                           |                  |
| `sections.2.blocks.1.rows.3.2` | You use the theme switch                                                                                                                                                                                                                                                                                                                      | Używasz przełącznika motywu                                                                                                                                                                                                                                                                                                                            |                  |
| `sections.2.blocks.1.rows.3.3` | Strictly necessary (you asked for it)                                                                                                                                                                                                                                                                                                         | Niezbędne (o to prosisz)                                                                                                                                                                                                                                                                                                                               |                  |
| `sections.2.blocks.1.rows.3.4` | Until you change it or clear your browser data                                                                                                                                                                                                                                                                                                | Do czasu zmiany wyboru lub wyczyszczenia danych przeglądarki                                                                                                                                                                                                                                                                                           |                  |

### `skills.ts`

| Key     | EN                               | PL draft                                | Owner correction |
| ------- | -------------------------------- | --------------------------------------- | ---------------- |
| `title` | Everything orbits the user       | Wszystko krąży wokół użytkownika        |                  |
| `aside` | …and they shouldn’t even notice. | …a on nie powinien nawet tego zauważyć. |                  |

### `theme.ts`

| Key      | EN         | PL draft     | Owner correction |
| -------- | ---------- | ------------ | ---------------- |
| `toggle` | Dark theme | Ciemny motyw |                  |

### Experience chapters (`content/experience.ts`)

The whole section is new. Organisation names and roles equal in both languages are left out.

| Key                           | EN                                                                                                                                               | PL draft                                                                                                                                                                    | Owner correction |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `archon.date`                 | 2026 — NOW                                                                                                                                       | 2026 — OBECNIE                                                                                                                                                              |                  |
| `archon.summary`              | A Polish architecture studio selling ready-made house plans online. I handle UI/UX design and develop its legacy Ruby on Rails platform.         | Polska pracownia architektoniczna, która sprzedaje gotowe projekty domów online. Odpowiadam za projektowanie UI/UX i rozwijam jej starszą platformę w Ruby on Rails.        |                  |
| `archon.uiux.title`           | UI/UX design                                                                                                                                     | Projektowanie UI/UX                                                                                                                                                         |                  |
| `archon.uiux.description`     | Designing interfaces and user flows for the company’s web platform.                                                                              | Projektuję interfejsy i ścieżki użytkownika dla firmowej platformy.                                                                                                         |                  |
| `archon.rails.title`          | E-commerce platform                                                                                                                              | Platforma e-commerce                                                                                                                                                        |                  |
| `archon.rails.description`    | Developing the Ruby on Rails platform behind the online house plan catalog and sales.                                                            | Rozwijam platformę w Ruby on Rails, na której działa katalog i sprzedaż projektów domów online.                                                                             |                  |
| `vitresoft.date`              | 2023 — 2026                                                                                                                                      | 2023 — 2026                                                                                                                                                                 |                  |
| `vitresoft.summary`           | One of Poland’s largest game-server hosts. I co-built its new platform before launch and then owned the frontend as its only frontend developer. | Jeden z największych polskich hostingów serwerów gier. Współtworzyłem nową platformę przed jej startem, a potem odpowiadałem za frontend jako jedyny programista frontendu. |                  |
| `vitresoft.panel.title`       | Hosting control panel                                                                                                                            | Panel hostingu                                                                                                                                                              |                  |
| `vitresoft.panel.description` | Configure, buy and upgrade servers, manage files and follow the live console, all in the browser.                                                | Konfiguracja, zakup i rozbudowa serwerów, zarządzanie plikami i konsola na żywo, wszystko w przeglądarce.                                                                   |                  |
| `vitresoft.shop.title`        | Item shop builder                                                                                                                                | Kreator sklepów                                                                                                                                                             |                  |
| `vitresoft.shop.description`  | Lets server admins open their own item shops. Co-built from scratch with the backend team.                                                       | Pozwala administratorom serwerów otwierać własne sklepy z przedmiotami. Zbudowany od zera razem z zespołem backendu.                                                        |                  |
| `vitresoft.ab.title`          | Data-driven UX                                                                                                                                   | UX oparty na danych                                                                                                                                                         |                  |
| `vitresoft.ab.description`    | I owned UI/UX decisions and A/B-tested them, keeping the variants that improved experience and sales.                                            | Odpowiadałem za decyzje UI/UX i sprawdzałem je testami A/B, zostawiając warianty, które poprawiały doświadczenie i sprzedaż.                                                |                  |
| `vitresoft.ab.tags`           | A/B Testing, UX                                                                                                                                  | Testy A/B, UX                                                                                                                                                               |                  |
| `vitresoft.live.title`        | Gaming event web apps                                                                                                                            | Aplikacje na eventy                                                                                                                                                         |                  |
| `vitresoft.live.description`  | Web apps for Polish gaming events with popular content creators.                                                                                 | Aplikacje webowe na polskie wydarzenia gamingowe z popularnymi twórcami internetowymi.                                                                                      |                  |
| `peryskop.date`               | 2023 — NOW                                                                                                                                       | 2023 — OBECNIE                                                                                                                                                              |                  |
| `peryskop.summary`            | Free online psychological support. I joined as the only developer and grew a form tool into a platform for delivering help.                      | Bezpłatne wsparcie psychologiczne online. Dołączyłem jako jedyny programista i rozwinąłem narzędzie do formularzy w platformę do udzielania pomocy.                         |                  |
| `peryskop.chat.title`         | Real-time support chat                                                                                                                           | Czat wsparcia na żywo                                                                                                                                                       |                  |
| `peryskop.chat.description`   | A custom WebSocket chat connecting help seekers, volunteers and admins.                                                                          | Własny czat na WebSocketach, który łączy osoby szukające pomocy, wolontariuszy i administratorów.                                                                           |                  |
| `peryskop.match.title`        | Shared UI library                                                                                                                                | Wspólna biblioteka UI                                                                                                                                                       |                  |
| `peryskop.match.description`  | I designed the app’s UI and built one Tamagui component library that powers both the web app and the React Native app.                           | Zaprojektowałem interfejs aplikacji i zbudowałem jedną bibliotekę komponentów w Tamagui, na której działa zarówno aplikacja webowa, jak i aplikacja React Native.           |                  |
| `peryskop.pair.title`         | Conversation dashboard                                                                                                                           | Panel rozmów                                                                                                                                                                |                  |
| `peryskop.pair.description`   | Pairs each person seeking help with a volunteer and keeps every ongoing conversation in one calm place.                                          | Łączy każdą osobę szukającą pomocy z wolontariuszem i trzyma wszystkie trwające rozmowy w jednym spokojnym miejscu.                                                         |                  |
| `peryskop.form.title`         | Forms & access control                                                                                                                           | Formularze i dostęp                                                                                                                                                         |                  |
| `peryskop.form.description`   | Authorization, roles and forms designed for people who aren’t technical.                                                                         | Autoryzacja, role i formularze zaprojektowane dla osób nietechnicznych.                                                                                                     |                  |
| `peryskop.form.tags`          | React, Access control                                                                                                                            | React, Kontrola dostępu                                                                                                                                                     |                  |
| `wsb-nlu.date`                | 2023 — 2027                                                                                                                                      | 2023 — 2027                                                                                                                                                                 |                  |
| `wsb-nlu.role`                | B.Eng. in Computer Science                                                                                                                       | Studia inżynierskie, informatyka                                                                                                                                            |                  |
| `wsb-nlu.summary`             | Part-time studies in Nowy Sącz, alongside work.                                                                                                  | Studia zaoczne w Nowym Sączu, równolegle z pracą.                                                                                                                           |                  |
| `wsb-nlu.secure.title`        | Cybersecurity specialization                                                                                                                     | Specjalizacja: cyberbezpieczeństwo                                                                                                                                          |                  |
| `wsb-nlu.secure.description`  | Learning how to build software that keeps people and their data safe.                                                                            | Uczę się tworzyć oprogramowanie, które chroni ludzi i ich dane.                                                                                                             |                  |
| `wsb-nlu.secure.tags`         | Security                                                                                                                                         | Bezpieczeństwo                                                                                                                                                              |                  |

### Skills list (`content/skills.ts`)

| Key              | EN          | PL draft  | Owner correction |
| ---------------- | ----------- | --------- | ---------------- |
| `skillRings.2.4` | A/B Testing | Testy A/B |                  |
