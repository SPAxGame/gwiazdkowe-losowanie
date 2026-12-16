# Gwiazdkowe losowanie

[**Otwórz aplikację**](https://spaxgame.github.io/gwiazdkowe-losowanie/) · [**Pobierz z GitHuba**](https://github.com/SPAxGame/gwiazdkowe-losowanie/releases/latest)

Wpisz nazwę losowania, budżet na osobę i od 3 do 30 imion. Możesz wkleić całą listę, rozdzielając imiona przecinkami lub nowymi wierszami. Jeśli dwie osoby mają to samo imię, dodaj inicjały.

![Strona startowa z kołem i formularzem](./podglad.jpg)

Każda grupa losuje niezależnie. Każdy dostaje jedną osobę, nikt nie trafia na siebie. Imiona i wyniki nie są zapisywane w repozytorium. Uczestnicy otwierają zaproszenia w przeglądarce, bez konta GitHub.

## Instalacja

| Urządzenie | Jak uruchomić |
|---|---|
| [Windows 10 lub 11, x64](https://github.com/SPAxGame/gwiazdkowe-losowanie/releases/latest/download/Gwiazdka-Windows-x64.zip) | Rozpakuj cały ZIP z wydania i otwórz `Gwiazdka.exe`. Zostaw plik `resources.neu` obok programu. Wymagany jest WebView2. |
| [Mac z Intelem lub Apple Silicon](https://github.com/SPAxGame/gwiazdkowe-losowanie/releases/latest/download/Gwiazdka-macOS.zip) | Rozpakuj ZIP dla macOS i przenieś aplikację do Programów. Możesz też otworzyć stronę w Safari i wybrać **Plik → Dodaj do Docka**. |
| [iPhone i iPad](https://support.apple.com/pl-pl/guide/iphone/iphea86e5236/ios) | Otwórz aplikację w Safari. Wybierz **Udostępnij → Dodaj do ekranu początkowego**. Jeśli widzisz przełącznik otwierania jako aplikacji internetowej, włącz go i stuknij **Dodaj**. |
| [Android](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=pl) | Otwórz aplikację w Chrome i wybierz **Zainstaluj** lub skorzystaj z menu **⋮ → Dodaj do ekranu głównego → Zainstaluj**. |

Wersja internetowa działa także na komputerze. Po pobraniu zasobów możesz tworzyć losowania i otwierać osobiste zaproszenia bez internetu. W zainstalowanej aplikacji wybierz **Mam zaproszenie** i wklej otrzymany link. Przesłanie linku przez komunikator oraz pierwsze otwarcie strony na nowym urządzeniu wymagają połączenia.

Wydania komputerowe nie mają podpisu wydawcy ani notaryzacji Apple. Jeśli system blokuje otwarcie programu, skorzystaj z wersji internetowej.

**Każdemu wyślij jego własne zaproszenie.** Posiadacz linku, w tym organizator, może poznać przypisany wynik. Nie publikuj linków na grupie. Po odświeżeniu formularza lista zniknie, a wysłane zaproszenia nadal będą działać.

## Dla osób uruchamiających własną kopię

| Gdzie działa strona | Co wysyłasz | Jak wrócić do wyniku |
|---|---|---|
| GitHub Pages | Każdej osobie jej własny link w prywatnej wiadomości | Otwórz ponownie ten sam link |
| Cloudflare Workers | Jeden link dla całej grupy | Otwórz go w tej samej przeglądarce i wybierz „Pokaż mój wynik” |

### GitHub Pages

1. [Utwórz repozytorium](https://github.com/new), np. `gwiazdkowe-losowanie`. Do publikacji na koncie GitHub Free wybierz **Public**. Pomiń dodawanie README, bo projekt już je ma.
2. Jeśli masz ZIP, rozpakuj go. W repozytorium kliknij **uploading an existing file** lub **Add file → Upload files**. Przeciągnij zawartość katalogu projektu. Folder `docs` ma leżeć obok `README.md`. Zatwierdź przez **Commit changes**.
3. Otwórz **Settings → Pages**. W sekcji **Build and deployment** wybierz **Deploy from a branch**, gałąź **main**, folder **/docs** i kliknij **Save**.
4. Po udanej publikacji kliknij **Visit site**. Adres tej strony udostępniaj osobom, które chcą organizować własne losowania. [Instrukcja GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

**Zachowaj zaproszenia przed zamknięciem formularza.** Lista linków znika po odświeżeniu. Wysłane linki nadal działają pod tym samym adresem witryny. Każde nowe utworzenie listy to nowy układ. Wyślij wszystkim linki z jednej listy.

W tej wersji dane jednej pary są zakodowane we fragmencie adresu po znaku `#`. Każdy posiadacz linku, w tym organizator, może odczytać wynik lub zmienić jego kopię. Linki nie są szyfrowane, nie mają daty ważności i nie można ich pojedynczo odwołać. Nie wklejaj ich na publiczny czat ani do repozytorium.

### Budowanie paczek dla Windows i macOS

Zainstaluj Node.js 24 LTS. W katalogu z `package.json` wykonaj kolejno

```sh
npm ci
npm test
npm run build
```

W folderze `dist` znajdziesz obie paczki i plik z sumami SHA-256. Skrypt pobiera [Neutralinojs](https://github.com/neutralinojs/neutralinojs/releases/tag/v6.11.0) i sprawdza jego sumę przed użyciem. Wersja komputerowa tworzy osobiste zaproszenia kierujące do publicznej aplikacji. Jeśli udostępniasz własną kopię na GitHub Pages, ustaw przed budową zmienną środowiskową `APP_URL` na swój adres HTTPS z końcowym ukośnikiem. Pusta wartość oznacza tworzenie samych kodów.

### Cloudflare Workers

Do wspólnego linku potrzebne są Node.js w aktualnej wersji LTS, npm i konto Cloudflare. Sklonuj własne repozytorium lub rozpakuj ZIP. W folderze z `package.json` uruchom kolejno

```sh
npm ci
npm test
npm run dev
```

Otwórz lokalny adres z terminala i wypróbuj zaproszenie na fikcyjnych danych. Do symulacji kilku osób użyj oddzielnych profili przeglądarki. Zakończ serwer skrótem Ctrl+C.

Przed publikacją wybierz wolną nazwę usługi w polu `name` w `wrangler.jsonc`. Nie używaj nazwy istniejącej produkcyjnej usługi ani identyfikatora limitu używanego przez inny projekt na koncie. Sprawdź limity i koszt wybranego planu Cloudflare. Następnie wykonaj

```sh
npx wrangler login
npm run deploy
```

Podziel się adresem HTTPS z końca wdrożenia. Kod tworzy osobny [Durable Object](https://developers.cloudflare.com/durable-objects/get-started/) dla każdej grupy. Konfiguracja zawiera migrację tworzącą tę usługę. Nie trzeba wpisywać żadnego klucza API do plików strony.

- Zaproszenie grupowe działa przez 60 dni. Po tym czasie aplikacja odrzuca próby odczytu. Alarm zleca usunięcie stanu grupy z bieżącej pamięci Cloudflare.
- Każdy z linkiem zobaczy imiona. Przy pierwszym losowaniu sam wybiera wolne imię. Dlatego współdziel link tylko w zaufanej grupie. Używaj pseudonimów, jeśli nie chcesz podawać imion.
- Przeglądarka zachowuje lokalny identyfikator dla danej grupy. Wyczyszczenie danych strony, zmiana telefonu lub zamknięcie trybu prywatnego może odciąć dostęp do wyniku. Każdy uczestnik potrzebuje własnej przeglądarki lub profilu.
- Serwer dostaje sekret zaproszenia w treści żądania i szyfruje nim stan grupy. Aplikacja nie oferuje podglądu par ani listy obecności. Operator serwera kontroluje kod i może mieć dostęp do danych podczas obsługi żądania. Nie zapisuj treści żądań w logach.
- Przy udostępnianiu usługi publicznie sprawdź ustawienia ochrony przed nadużyciami, limity, informacje dla użytkowników o przetwarzaniu danych i zasady stosowane w Twoim wdrożeniu.

## Jak działa koło

Aplikacja tworzy jeden losowy cykl dla całej grupy. Każda osoba daje prezent kolejnej, a ostatnia pierwszej. Dzięki temu działa też nieparzysta liczba osób. Koło pokazuje wynik ustalony przy tworzeniu zaproszeń. Zmiana czasu animacji lub ponowne otwarcie tego samego zaproszenia zachowuje wynik.

Testy algorytmu można uruchomić przez `npm test`. Grafiki i licencje wykorzystanych zasobów opisano w [wykazie źródeł](docs/assets/zrodla.txt).
