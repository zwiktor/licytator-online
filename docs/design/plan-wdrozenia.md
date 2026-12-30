# Plan wdrożenia designu v1

Każdy krok = jedna gałąź = jeden PR (zasady z `CLAUDE.md`: scenariusze → bramka 1 → TDD → PR → bramka 2 → partia na telefonach). Kroki domeny przed ekranami, które ich potrzebują.

## Decyzje dla całego planu

- **Klient przebudowywany stopniowo**, ekran po ekranie: nowe moduły w `public/` (`ukladu.js`, `stol.js`, `panele.js`…), stary kod usuwany razem z ekranem, który zastępują. `pokazanaWiedza` znika z klienta w kroku 0a razem z serwerem.
- **Czcionki:** pakiety `@fontsource/fraunces` i `@fontsource/nunito-sans` (devDependencies); `npm run tokeny` kopiuje potrzebne woff2 (latin, latin-ext, wagi z `tokeny.json`) do `public/fonts`.
- **Zmienne CSS:** ścieżka w `tokeny.json` złączona myślnikami: `kolor.stol` → `--kolor-stol`, `kolor.kategoria.egipt.ciemny` → `--kolor-kategoria-egipt-ciemny`; tablice z indeksem (`--postac-ubranie-0`). Klucze z `$` pomijane.
- **Podgląd stanów do zrzutów:** `public/podglad.html?widok=<nazwa>` ładuje widok gracza z `test/podglad/widoki.js` (stany budowane domeną, więc zawsze z aktualnym kształtem; podaje je `npm run zrzuty`) i rysuje go tym samym kodem co gra; zdarzenia z pliku odtwarza na żądanie. Każdy ekran z `ekrany.md` ma tam swój wpis. `npm run zrzuty` (Playwright jako devDependency, poza `npm test`) robi zrzuty wszystkich plików we wszystkich rozmiarach z `implementacja.md` §1.
- **Kolejność:** kroki 1–2 mogą ruszyć od razu; krok 3 i dalsze wymagają kroków 0a/0b (pola widoku z `widok-designu.test.js`, bramka 1 zaliczona 30.12.2026). Każdy krok z panelem robi też zrzuty w trybie „Duży”.

## 0. Zasady i serwer (bramka 1 zaliczona 30.12.2026 dla #14–#16; `widok-designu.test.js` zatwierdzone 30.12.2026)

| PR | Co | Warunek |
|---|---|---|
| #14 | przebicia +10/+20/+50 | scalony, w kodzie |
| #16 | oferta zablokowanego prowadzącego, bez pokazywania wiedzy, wspólnik, bufor 1 s | scenariusze scalone – TDD w domenie (krok 0a) |
| #15 | komunikaty błędów dołączania, dane dla ekranów, ankieta w wersji 2 | scenariusze scalone – TDD w serwerze (krok 0b) |

Krok 0a i 0b: zamienić `doZrobienia` na testy i kod (strażnik zasad + symulator przy 0a, recenzent serwera przy 0b). Dopiero potem ekrany, które z nich korzystają.

## 1. Fundament klienta

`npm run tokeny` generuje `public/tokeny.css` i kopiuje `public/teksty.json` z `docs/design/` (pliki wygenerowane są w repozytorium); czcionki woff2 w `public/fonts`; `public/ikony.svg` z grafik mockupu (`implementacja.md` §7). Bez zmian wyglądu ekranów.
**Akceptacja:** test w `npm test` sprawdza, że wygenerowane pliki są aktualne i że każdy klucz użyty w nowych modułach istnieje w `teksty.json`. Lista napisów na sztywno w starym kliencie maleje z każdym krokiem; pusta po kroku 9.

## 2. Układy i bezpieczne obszary

Trzy układy według `implementacja.md` §1 (progi, strefy, stół skalowany jako blok), `env(safe-area-inset-*)`; bez PWA (v1 tylko w przeglądarce).
**Akceptacja:** `npm run zrzuty` (Playwright jako devDependency, poza `npm test`) robi zrzuty 360×640, 390×844, 412×915, 844×390, 1024×768, 1366×768, 1920×1080; brak treści poza bezpiecznym obszarem, cele ≥ 44 px.

## 3. Stół i licytacja jawna

Postacie, plakietki, kafelki (z Blokerem i W), dymki, linia ceny, przebicia z ceną po przebiciu, timer, wynik licytacji, karta bez ofert, „Ktoś Cię uprzedził” z buforem 1 s, za mało gotówki.
**Akceptacja:** ekrany z `ekrany.md` (sekcja Licytacja, runda 1) zgodne z mockupem; recenzja designu (zrzuty 360 px).

## 4. Bloker

Przycisk w czerwieni, wybór celu (czas biegnie), blokada, blokada prowadzącego, blokada na Tobie, Bloker użyty / odnowiony.
**Akceptacja:** scenariusze PR #16 zielone; klawisz B i Esc.

## 5. Panele

Wiedza (zakładki, wspólnik), efekt kategorii („i”), karty gracza, „Gra i ustawienia” (koło zębate, Dźwięk, Wibracje).
**Akceptacja:** panel nigdy nie zasłania ceny, czasu, przebić i Blokera (test na zrzutach).

## 6. Runda 2 i dogrywka

Pole kwoty, −50/−10, potwierdzenie, oferta złożona, odsłonięcie, zablokowana, dogrywka, losowanie.

## 7. Runda 3

Rewers, odkrycie (też bez ofert), efekty po kolei.

## 8. Wejście, lobby, przygotowanie

Start, błędy, ustawienia (localStorage), lobby gospodarza i gracza, „Jak grać”, przygotowanie z otwartą Wiedzą.

## 9. Koniec partii i meczu

Kostka, tabela, szczegóły bonusów, karty i ceny, wartości kart, pasek ankiety pod tabelą, koniec meczu.

## 10. Dźwięk i dopracowanie

Ruch dodaje się **razem z każdym ekranem** (kroki 3–9, czasy i krzywe z tokenów, tabela zdarzeń w `implementacja.md` §3). Tu: dźwięki Web Audio, wibracje, przełączniki, przegląd `prefers-reduced-motion`.

## Testy na każdym kroku

- `npm test` zielony (domena i serwer).
- Zrzuty ekranów w trzech układach w opisie PR.
- Ukryta informacja: test widoku dla każdego nowego pola (wartości kart, zakryta karta, cudze oferty w ciemno, wiedza innych).
- Po kroku 3, 6 i 9: partia na telefonach (bramka 3), uwagi jako issues.
