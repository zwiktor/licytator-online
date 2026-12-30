# Licytator online

Wersja online aukcyjnej gry karcianej **Licytator** dla 4 graczy, do testów z szerszą pulą osób. Gracze wchodzą przez link, bez konta i instalacji, głównie z telefonu.

- Specyfikacja: https://claude.ai/artifact/6P2ATyHmaPezt88BgDn3Sg
- Instrukcja gry (wersja pudełkowa): https://claude.ai/code/artifact/7936433a-7ce6-46d8-a781-66b982ad1a84
- Zasady pracy nad kodem: [`CLAUDE.md`](CLAUDE.md), słownik pojęć: [`docs/slownik.md`](docs/slownik.md), zasady w wersji online: [`docs/zasady-online.md`](docs/zasady-online.md)

## Stan (grudzień 2026)

Gra jest w pełni grywalna od lobby do końca meczu. Wygląd jest na razie prosty – dopracujemy go w kolejnym etapie.

- [x] Lobby: stół z 4-literowym kodem, link, 4 miejsca, pseudonim, scenariusz 1–3 lub losowy, boty testowe, instrukcja „Jak grać”
- [x] Przygotowanie: minuta na karty wiedzy, przycisk „Gotowy” (start, gdy gotowi wszyscy)
- [x] Komunikat przed każdą rundą: koniec poprzedniej, dopłata 500 zł, opis następnej
- [x] Runda 1: 8 kart, licytacja jawna przyciskiem „Przebij” (+50 zł), timer 10 s
- [x] Runda 2: 4 pary, oferty w ciemno (30 s lub do kompletu ofert), dogrywka przy remisie, losowanie bez podbicia
- [x] Runda 3: 4 pary z zakrytą drugą kartą, licytacja jawna jednej ceny za parę
- [x] Bloker: wyklucza gracza z licytacji, odnawia timer, cena się nie cofa; odnawiany przez kartę Słowian
- [x] Efekty kategorii: Inkowie, Orient, Słowianie od razu; Egipt, Polinezja, Unikaty (wspólny rzut kostką) na końcu
- [x] Podsumowanie partii jak arkusz wyników, mecz do 2 wygranych (wspólne zwycięstwo możliwe), kolejna partia z losowym niezagranym scenariuszem
- [x] Powrót na miejsce po odświeżeniu strony, gra toczy się dalej bez graczy offline
- [ ] Wygląd: karty w Stylu A z płótna, czytelniejszy stół
- [ ] Dane z testów (zapis partii do analizy) i ankieta po partii
- [ ] Limit częstotliwości wiadomości, sprawdzanie zajętości kodu stołu

## Architektura

| Warstwa | Folder | Co robi |
|---|---|---|
| Domena | `src/domain/` | Reguły gry jako czyste funkcje, bez sieci, zegara i `Math.random()`. `lobby.js` (miejsca, boty), `partia.js` (rozdanie, rundy, licytacje, Bloker, efekty), `punktacja.js` (wynik końcowy), `stol.js` (lobby + partia + boty + mecz), `losowosc.js` (generator z ziarnem 128-bit), `dane/` (karty, scenariusze, kwoty) |
| Serwer | `src/server/worker.js` | Cloudflare Worker. Każdy stół to jeden Durable Object (`Table`): trzyma stan, połączenia WebSocket i alarm na najbliższy termin (koniec licytacji, ekranu wyniku, przygotowania, przerwy, oferta bota). Wysyła każdemu graczowi tylko jego widok. |
| Klient | `public/` | HTML, CSS i JS bez kroku budowania: `app.js` (połączenie i wybór ekranu), po jednym module na ekran (`start.js`, `lobby.js`, `przygotowanie.js`, `stol.js`, `koniec.js`), opisy ekranów bez DOM w `*-model.js`, napisy w `teksty.json`. |

Ukryta informacja (wartości kart spoza kart wiedzy, karty odłożone, zakryta karta rundy 3, kwoty ofert w ciemno, rzut kostką) nigdy nie trafia do widoku gracza przed czasem – pilnują tego testy i symulator.

Wersja zapisanego stanu (`WERSJA_STANU` w `stol.js`) rośnie przy każdej zmianie kształtu stanu. Stół zapisany przez starszą wersję wraca do lobby z tymi samymi graczami.

## Testy

```bash
npm test
```

Ponad 230 scenariuszy po polsku (`test/domain/`), czyta się je jak zasady gry. Nie wymagają instalowania pakietów (Node 22+). `symulacja.test.js` rozgrywa 300 losowych pełnych partii i sprawdza niezmienniki: gotówka ≥ 0, dokładny bilans, każda karta w jednym miejscu, brak wycieku kwot w ciemno i zakrytej karty, suma wyniku zgodna ze składnikami.

## Jak pracujemy

Każda zmiana przechodzi cykl z `CLAUDE.md`: scenariusze → zatwierdzenie przez Wiktora → TDD → recenzja (gdy dotyczy serwera lub ukrytej informacji) → pull request → scalenie → test na telefonach. Nigdy nie pushujemy prosto na `main`.

## Pliki z designu

`public/tokeny.css`, `public/teksty.json`, `public/ikony.svg` i `public/fonts/` są generowane z `docs/design/`. Po zmianie designu: `npm install`, `npm run tokeny` i dodaj zmienione pliki. `npm test` przypomni, gdy będą nieaktualne.

`npm run zrzuty` robi zrzuty nowych ekranów we wszystkich rozmiarach (folder `zrzuty/`) i sprawdza bezpieczne obszary, cele dotyku 44 px, odstępy i nakładanie się elementów. Pierwszy raz: `npm install` i `npx playwright install chromium`. `npm run zrzuty -- --serwer` uruchamia sam podgląd: http://localhost:4173/podglad.html?widok=runda-1.

## Uruchomienie lokalnie

Potrzebny Node.js 22 lub nowszy.

```bash
npm install
npm run dev
```

Gra działa wtedy pod http://localhost:8787. Najprościej testować samemu z botami: usiądź na miejscu 1, przy pozostałych miejscach kliknij „Dosiądź bota”.

## Wdrożenie

Jednorazowo:

1. Załóż darmowe konto na https://dash.cloudflare.com (karta nie jest potrzebna) i wybierz subdomenę `*.workers.dev` w „Workers & Pages”.
2. Zaloguj narzędzie: `npx wrangler login`.
3. Wdróż: `npm run deploy`. Gra będzie pod adresem `https://licytator.<twoja-subdomena>.workers.dev`.

Automatycznie z GitHuba:

1. W Cloudflare utwórz API token z szablonu „Edit Cloudflare Workers”.
2. W repozytorium dodaj sekrety `CLOUDFLARE_API_TOKEN` i `CLOUDFLARE_ACCOUNT_ID` (Settings → Secrets and variables → Actions).
3. Każdy PR uruchamia testy, a scalenie do `main` wdraża grę po zielonych testach (`.github/workflows/deploy.yml`).

## Limity darmowego planu

Durable Objects w planie Workers Free: 100 000 żądań dziennie, wiadomości WebSocket liczone w proporcji 20:1, 5 GB danych. Jedna partia to kilkaset wiadomości, więc na testy wystarczy z dużym zapasem.

## Ankiety

Po każdej partii gracze mogą wypełnić krótką ankietę. Odpowiedzi trafiają do bazy Cloudflare D1 (`licytator`). Pobierzesz je jako CSV: Actions → „Eksport ankiet” → Run workflow. Szczegóły są w `docs/zasady-online.md`.

## Stół testowy

Dopisz `?test=1` do adresu gry i w lobby zaznacz „Stół testowy”. Gospodarz dostaje wtedy skróty: „Dalej”, „Do rundy 2/3” i „Zakończ partię”. Szczegóły są w `docs/zasady-online.md`.
