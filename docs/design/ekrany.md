# Ekrany i stany – co widać i skąd dane

Każdy ekran istnieje w trzech układach: **16:9** (komputer, tablet), **poziom** (telefon 844×390) i **pion** (telefon 390×844). Nazwy jak w mockupie (iteracja 7). Pola w kolumnie „Dane” to pola widoku serwera (`widokStolu` → `partia` = `widokPartii`, `mecz`, lobby). „Brak” = trzeba dodać w serwerze; scenariusze są już w `test/domain/ekrany.test.js` i `zasady-zmiany.test.js` jako `doZrobienia`.

Klient niczego nie liczy z reguł: przyciski, kwoty i komunikaty wynikają z widoku.

## Wejście i lobby

| Ekran | Co widać | Dane |
|---|---|---|
| Start | pseudonim, „Utwórz stół”, kod + „Dołącz”, „Ustawienia” | lokalne; `POST /api/new` |
| Start · błąd kodu / pseudonimu | czerwona obwódka pola, komunikat z „!” pod polem | błąd z serwera: `brakStolu`, `pseudonimZajety`, `pseudonimPusty`, `pseudonimZaDlugi` |
| Start · stół pełny / trwa partia / brak połączenia | kremowa informacja z czerwonym paskiem i wyjściem | błąd z serwera: `stolPelny`, `trwaPartia` |
| Ustawienia | pseudonim, Dźwięk, Wibracje, rozmiar tekstu, język | `localStorage` (bez serwera) |
| Lobby gospodarza | 4 miejsca, boty, scenariusz 1–3 / losowy, „Stół testowy” tylko z `?test=1`, „Rozpocznij” nieaktywny bez 4 graczy | `miejsca`, `ty`, `scenariusz` (gospodarz = miejsce 0) |
| Lobby gracza | miejsca, scenariusz, „Jesteś przy stole…” | jw. |
| Jak grać | 5 bloków zasad, ikony kategorii → okno efektu | statyczne |
| Przygotowanie | **panel „Twoja wiedza” otwarty**, scenariusz, 1000 zł i Bloker, postacie GOTOWE/czeka, kategorie, „Gotowe” z cofnięciem, 60 s | `przygotowanie.pozostaloMs`, `przygotowanie.gotowi`, `mojaWiedza` (`wspolnik` przy wspólnej karcie = miejsce), `scenariusz` |

## Licytacja

| Ekran | Co widać | Dane |
|---|---|---|
| Runda 1 · pierwsza oferta | „Brak ofert · zacznij”, przyciski z pierwszą kwotą | `licytacja.cena = null`, `najwyzsza = null` (pierwsza kwota = +10/+20/+50 od 0) |
| Runda 1 | linia ceny, dymki, przebicia z ceną po przebiciu, timer, kafelki z Blokerem i wspólnikiem | `licytacja.{cena,najwyzsza,pozostaloMs,blokady}`, `gracze[].{gotowka,bloker,kolekcja}`, `licytacja.{czasMs,buforMs}` |
| Bufor 1 s / Ktoś Cię uprzedził | po każdej zmianie ceny przyciski przygaszone 1 s z nowymi cenami; złoty napis tylko, gdy dotknięcie dotarło mimo to | błąd akcji z `kod: uprzedzil`, `licytacja.buforMs` |
| Za mało gotówki | przebicie ponad saldo nieaktywne „brak gotówki” | `gracze[ty].gotowka` vs `cena` |
| Wybór celu Blokera | cele ze złotą przerywaną obwódką, przebicia wstrzymane, czas biegnie, „Anuluj” | tylko klient + `blokady` (kto już zablokowany) |
| Blokada prowadzącego | zablokowany szary ze znakiem ⊘, jego dymek złoty, „{imie}: oferta zostaje w mocy”, timer 10 s | `blokady`, `najwyzsza` |
| Cel już zablokowany | komunikat „Ten gracz jest już zablokowany…”, Bloker niezużyty, wybór trwa | błąd akcji `blokuj` |
| Blokada na Tobie | Twoja plakietka ze znakiem ⊘, Bloker „Zablokowano”, „Blokada na Tobie: X. Nie licytujesz tej karty.” | `blokady` |
| Inny gracz offline | szara plakietka, znacznik „offline” | `miejsca[].online` |
| Brak połączenia (własne) | stół przygaszony, okno na środku: `polaczenie.tytul`, `opis`, `stan` (iteracja 8), przyciski nieaktywne | stan WebSocket |
| Panele: Wiedza, efekt („i”), karty gracza, Gra i ustawienia (na telefonie w poziomie panel zasłania Bartka i Dawida – świadomie; wspólnik jest w nagłówku Wiedzy) | panel z lewej (16:9, poziom) / arkusz od dołu (pion); cena, czas, przebicia i Bloker zostają widoczne | `mojaWiedza[].pozycje[].{nr,lot,nazwa,wartosc}`, `gracze[k].kolekcja`, `scenariusz.efekty` |
| Wynik licytacji (3 s) | karta leci do zwycięzcy, panel wyniku, saldo po zapłacie, efekty | `wynik.{karty,zwyciezca,cena,efekty,pozostaloMs}` |
| Karta bez ofert | „Brak ofert · [karta] wychodzi z gry”, „Dalej za 3 s” | `wynik.zwyciezca = null` |
| Runda 2 · w ciemno | „W ciemno · max {saldo}”, pole, −50/−10, +50/+20/+10, „Złóż ofertę” | `licytacja.{rodzaj:'ciemno',zlozyli,mojaOferta}` |
| Runda 2 · potwierdzenie | „Oferta jest ostateczna”, „Wróć” / „Tak, złóż” | tylko klient |
| Runda 2 · oferta złożona | kwota z ✓, „Czekamy na…”, Bloker dalej dostępny | `zlozyli`, `mojaOferta`, `czekamyNa` |
| Runda 2 · odsłonięcie | wszystkie kwoty, zwycięzca płaci raz | `wynik.oferty` |
| Runda 2 · wybór celu Blokera | czas bez zmian, „Złóż ofertę” wstrzymane | klient + `blokady` |
| Runda 2 · zablokowana | zamiast pola oferty wyjaśnienie | `blokady` |
| Dogrywka (w niej / bez Ciebie) | remisujący złoci, reszta „poza dogrywką”, „Bez blokad”; spoza dogrywki: „Dogrywka: X i Y”, przebicia wyłączone | `licytacja.{rodzaj:'dogrywka',uczestnicy,prog,blokadyDozwolone:false}` |
| Dogrywka · losowanie | obwódka krąży i staje, „Losowanie: X” | `wynik.losowanie`, `wynik.losowani` (remisujący), `wynik.zwyciezca` |
| Runda 3 | para, druga karta rewersem | `licytacja.karty[i].zakryta` |
| Runda 3 · odkrycie (też bez ofert) | obie karty, panel z odkrytą kartą i efektami | `wynik.karty`, `wynik.efekty` |
| Komunikat przed rundą 1 (6 s) | „Zaczynamy”, opis rundy 1, bez dopłaty | `przerwa.{runda:1,poprzednia:null,doplata:0}` |
| Komunikat przed rundą 2 i 3 (6 s) | koniec rundy, dopłata, opis rundy; linia dopłaty tylko, gdy `doplata > 0` | `przerwa.{runda,poprzednia,doplata,pozostaloMs}` |
| Stół testowy | plakietka „STÓŁ TESTOWY”, „Skróty” (gospodarz) | tryb testowy z lobby |

## Koniec

| Ekran | Co widać | Dane |
|---|---|---|
| Rzut kostką (3 s) | zawsze (domena rzuca zawsze); linia „Twoje Unikaty” tylko, gdy masz Unikaty | `wynikKoncowy` (kostka) |
| Koniec partii (gospodarz / gracz; pełny remis gdy `wynikKoncowy.zwyciezcy.length > 1`: napis `koniec.remis`, remisujący w złotym wierszu) | tabela 4 kolumn, „Szczegóły bonusów”, „Karty i ceny”, „Wartości kart”, „Następna partia” tylko gospodarz, **pasek ankiety pod tabelą** | `wynikKoncowy`, `mecz.wygrane`, `ankieta` |
| Szczegóły bonusów | na koniec / w grze, per gracz | `wynikKoncowy` (premie), `historia[].efekty` |
| Karty i ceny | zakładka na gracza: runda, karty, zapłacono, wartość, różnica | `historia[].{runda,karty[].wartosc,zwyciezca,cena,roznica}` (wartości i różnica dopiero po partii) |
| Wartości kart | 30 kart, Twoje podświetlone, odłożone nieoznaczone | `tabelaWartosci` |
| Ankieta (5 stron + „Dzięki”) | skale, doświadczenie, niejasne (wielokrotny wybór), pola otwarte, podziękowanie | `ankieta` (status) |
| Potwierdzenie następnej partii | gospodarz, gdy ktoś wypełnia ankietę | `wypelniajaAnkiete` (miejsca innych ludzi z niewysłaną ankietą; tylko u gospodarza, u innych `null`) |
| Koniec meczu (też wspólna wygrana; gospodarz / gracz) | wygrane wszystkich, historia partii, „Nowy mecz” tylko gospodarz | `mecz.{wygrane,partie,zwyciezcy,koniec}` |

## Do dodania w serwerze (podsumowanie)

Każda pozycja ma scenariusz: `test/domain/zasady-zmiany.test.js` (1, 2, 4), `test/domain/ekrany.test.js` (3, ankieta v2), `test/domain/widok-designu.test.js` (5–12).

Wszystko zrobione w krokach 0a i 0b.

1. Wspólnik wspólnej karty wiedzy w `mojaWiedza`.
2. Bufor 1 s w domenie.
3. Komunikaty błędów dołączania.
4. Usunięcie `pokazanaWiedza` i akcji `pokaz-wiedze`.
5. `mojaWiedza[].pozycje[].{lot,nazwa}` (klient nie ma danych kart).
6. `scenariusz.efekty` – tabele kwot efektów do paneli „i”.
7. `licytacja.czasMs` (pełna długość odliczania) i `licytacja.buforMs`.
8. `licytacja.czekamyNa` w rundzie 2.
9. Efekty z gry we wpisie `historia[]`.
10. Kod błędu w odpowiedzi (`implementacja.md` §4).
11. Pseudonim 1–20 znaków z kodem błędu.
12. Status ankiet innych ludzi dla gospodarza.
