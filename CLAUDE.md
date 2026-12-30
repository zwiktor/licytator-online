# Licytator online – zasady pracy

Aukcyjna gra karciana dla 4 graczy, wersja online do testów. Źródła prawdy o zasadach:
- Specyfikacja online: https://claude.ai/artifact/6P2ATyHmaPezt88BgDn3Sg
- Instrukcja gry: https://claude.ai/code/artifact/7936433a-7ce6-46d8-a781-66b982ad1a84
- Scenariusze 1–3: https://claude.ai/code/artifact/7f2b6b6d-d607-4b96-82eb-23bcd9fd32a4
- Słownik pojęć: `docs/slownik.md`
- Zasady w wersji online (z decyzjami): `docs/zasady-online.md` – aktualizuj przy każdej zmianie zasad
- Design v1 (tokeny, teksty, ekrany, plan wdrożenia): `docs/design/` – kod bierze liczby i napisy stamtąd

Gdy kod i instrukcja się różnią, wygrywa instrukcja. Wątpliwość w zasadach to pytanie do Wiktora, nie decyzja w kodzie.

## Architektura (DDD-lite)

| Warstwa | Folder | Co wolno |
|---|---|---|
| Domena | `src/domain/` | Czyste funkcje `(stan, akcja) → { stan, blad, zdarzenia }`. Zero importów z sieci, Cloudflare, DOM. Brak `Date.now()` i `Math.random()`: czas i losowość (`losowosc.js`, ziarno) przychodzą z zewnątrz. |
| Serwer | `src/server/` | Transport (WebSocket), trwałość, timery, widok dla gracza. Nie zawiera reguł gry. |
| Klient | `public/` | Wysyła akcje, rysuje stan. Nie liczy reguł. |

- Nazwy w domenie po polsku, zgodnie ze słownikiem (licytacja, oferta, para, Bloker…). Nazwy infrastruktury mogą zostać angielskie (np. klasa `Table`, wdrożona już w Durable Objects).
- Kwoty efektów, wartości kart i scenariusze to dane (`src/domain/dane/`), nie liczby w kodzie.
- Ukryta informacja (wartości kart, zakryta karta R3) nigdy nie trafia do widoku gracza przed czasem. Każdy widok ma test, który to sprawdza.

## Cykl jednej zmiany

1. **Scenariusze (BDD).** Zasady zapisane jako testy w `test/`, po polsku: `cecha` → `scenariusz` (Zakładając / Gdy / Wtedy). Nowe, jeszcze bez kodu: `doZrobienia("…")`. Wątpliwości w interpretacji wypisz osobno.
   → **Bramka 1 (Wiktor):** zatwierdza scenariusze i rozstrzyga wątpliwości. Bez tego nie piszemy implementacji.
2. **TDD.** Czerwony test → minimalny kod → zielony → refaktor. Najpierw domena, potem serwer, na końcu ekran.
3. **Weryfikacja.** `npm test` musi być zielony. Przy zmianach w silniku: symulator (gdy powstanie). Recenzent serwera tylko przy zmianach w komunikacji lub ukrytej informacji.
4. **Pull request** z gałęzi do `main`, szablon z listą kontrolną. CI uruchamia testy, wdrożenie rusza tylko po zielonych testach na `main`.
   → **Bramka 2 (Wiktor):** przegląd PR i scalenie.
   → **Bramka 3 (Wiktor):** partia na telefonach; uwagi jako issues.

Nigdy nie pushujemy prosto na `main`. Jedna zmiana = jedna gałąź = jeden PR, możliwie mały.

## Agenci (tylko tam, gdzie jest ryzyko)

| Zmiana | Scenariusze pisze | Dodatkowa recenzja |
|---|---|---|
| Reguły i silnik | strażnik zasad (świeży agent, czyta instrukcję, nie kod) | symulator |
| Serwer, ukryta informacja, timery | implementujący | recenzent serwera (świeży agent) |
| Ekrany i UX | implementujący | recenzent designu (zrzuty z `npm run zrzuty`, design v1 „Ciepły stół”, `docs/design/`) |
| Dane i balans | implementujący | symulator |
| Drobna poprawka | – | testy w CI |

## Oszczędność tokenów

- Walidacja przez testy, nie przez czytanie kodu: uruchom `npm test` i czytaj tylko nieprzechodzące testy.
- Czytaj pliki częściami i tylko te, których dotyczy zmiana.
- Agent recenzujący dostaje ścieżki plików i scenariusze, nie całą historię rozmowy.

## Polecenia

```bash
npm test        # wszystkie scenariusze (node:test, bez dodatkowych pakietów)
npm run tokeny  # po zmianie docs/design: generuje tokeny.css, teksty.json, ikony.svg i fonts/
npm run zrzuty  # zrzuty ekranów designu v1 i kryteria układu (wymaga przeglądarki Playwright)
npm run dev     # lokalny serwer (wymaga npm install)
npm run deploy  # ręczne wdrożenie; zwykle robi to CI po scaleniu do main
```
