# Szablon karty (bez ilustracji)

Decyzja 30.12.2026: pierwsza wersja ma karty bez obrazków. Szablon jest gotowy na ilustrację później (pole ilustracji).

## Wymiary

Baza 378×528 (proporcja 5:7), promień 18, złota obwódka 8 px (`akcent.zloto`) – karta zawsze odcina się od stołu. Skale w grze: 16:9 – 0,55 (wariant pełny); pion – 0,36 i poziom – 0,4 / 0,34 / 0,28 (wariant kompaktowy).

## Wariant pełny (skala ≥ 0,45)

| Strefa (y w bazie) | Wypełnienie | Treść |
|---|---|---|
| tło karty | `kategoria.*.ciemny` (60%) | — |
| pasek 18–78 | `kategoria.*.kolor` (10%) | koło `jasny` r 22 z symbolem kategorii |
| pole nazwy od 88 (90 px, rośnie przy 2 liniach) | `kategoria.*.jasny` (30%) | nazwa Fraunces 900, `tekst.naPanelu`, zawijanie po słowach (≤ 16 znaków w linii) |
| pole ilustracji do 410 | `ciemny` z obwódką 3 px `kolor` | na razie symbol kategorii, krycie 55% |
| pole opisu 420–510 | `jasny` | nazwa kategorii i krótki efekt („bonus na koniec partii”), Nunito Sans 800 |

## Wariant kompaktowy (skala < 0,45: telefony, małe karty)

Pasek z symbolem + jedno duże pole `jasny` z samą nazwą (≤ 11 znaków w linii). Bez pola ilustracji i opisu.

## Zasada rozmiaru

Wielkość czcionki w bazie = max(34, 15 / skala), najwyżej 70 → nazwa ma na ekranie co najmniej 14–15 px. Opis: max(26, 14 / skala). Mockup ma test, który to sprawdza (rozmiar, kontrast, mieszczenie się na karcie).

## Rewers

Tło #2E2419, złota obwódka, przerywana ramka, „?” Fraunces 150 złoty. Zakryta karta rundy 3.

## Karta Blokera (postać)

Tło `bloker.karta.tlo`, pasek `bloker.karta.pasek`, dłoń „stop” zamiast symbolu kategorii, nazwa „Bloker”, opis „Wyklucz gracza z licytacji”. Czerwień Blokera jest bliska Polinezji (#C0392B), dlatego Bloker nigdy nie ma rombu i zawsze ma dłoń „stop”; na stole nie występuje jako karta do licytacji.

## Nazwy kart

Z `src/domain/dane/karty.js` (30 kart). Najdłuższe: „Złoty Pręt Manco Capaca”, „Excalibur w kamieniu” – mieszczą się w 2 liniach w wariancie pełnym i w 3 w kompaktowym.
