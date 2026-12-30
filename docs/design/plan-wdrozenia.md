# Plan wdrożenia designu v1

Każdy krok = jedna gałąź = jeden PR (zasady z `CLAUDE.md`: scenariusze → bramka 1 → TDD → PR → bramka 2 → partia na telefonach). Kroki domeny przed ekranami, które ich potrzebują.

## 0. Zasady i serwer (bramka 1 zaliczona 30.12.2026)

| PR | Co | Warunek |
|---|---|---|
| #14 | przebicia +10/+20/+50 | scalony, w kodzie |
| #16 | oferta zablokowanego prowadzącego, bez pokazywania wiedzy, wspólnik, bufor 1 s | scenariusze scalone – TDD w domenie (krok 0a) |
| #15 | komunikaty błędów dołączania, dane dla ekranów, ankieta w wersji 2 | scenariusze scalone – TDD w serwerze (krok 0b) |

Krok 0a i 0b: zamienić `doZrobienia` na testy i kod (strażnik zasad + symulator przy 0a, recenzent serwera przy 0b). Dopiero potem ekrany, które z nich korzystają.

## 1. Fundament klienta

`public/tokeny.css` generowany z `docs/design/tokeny.json` (skrypt w `npm run`), czcionki Fraunces i Nunito Sans, `teksty.json` jako słownik. Bez zmian wyglądu ekranów.
**Akceptacja:** test sprawdza, że każdy klucz z `teksty.json` użyty w `public/` istnieje i żaden napis nie jest wpisany na sztywno (lista wyjątków pusta).

## 2. Układy i bezpieczne obszary

Trzy układy (16:9, poziom, pion) według szerokości i orientacji; `env(safe-area-inset-*)`.
**Akceptacja:** zrzuty 360×780, 390×844, 844×390, 1280×720 bez treści poza bezpiecznym obszarem.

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

## 10. Ruch i dźwięk

Animacje z prototypu (czasy z tokenów), `prefers-reduced-motion`, dźwięki Web Audio, wibracje, przełączniki.

## Testy na każdym kroku

- `npm test` zielony (domena i serwer).
- Zrzuty ekranów w trzech układach w opisie PR.
- Ukryta informacja: test widoku dla każdego nowego pola (wartości kart, zakryta karta, cudze oferty w ciemno, wiedza innych).
- Po kroku 3, 6 i 9: partia na telefonach (bramka 3), uwagi jako issues.
