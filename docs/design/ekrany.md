# Ekrany i stany – co widać i skąd dane

Każdy ekran istnieje w trzech układach: **16:9** (komputer, tablet), **poziom** (telefon 844×390) i **pion** (telefon 390×844). Nazwy jak w mockupie (iteracja 7). Pola w kolumnie „Dane” to pola widoku serwera (`widokStolu` → `partia` = `widokPartii`, `mecz`, lobby). „Brak” = trzeba dodać w serwerze (scenariusze w PR #15 i #16).

Klient niczego nie liczy z reguł: przyciski, kwoty i komunikaty wynikają z widoku.

## Wejście i lobby

| Ekran | Co widać | Dane |
|---|---|---|
| Start | pseudonim, „Utwórz stół”, kod + „Dołącz”, „Ustawienia” | lokalne; `POST /api/new` |
| Start · błąd kodu / pseudonimu | czerwona obwódka pola, komunikat z „!” pod polem | błąd z serwera; **brak**: „Nie ma stołu o kodzie” (PR #15) |
| Start · stół pełny / trwa partia / brak połączenia | kremowa informacja z czerwonym paskiem i wyjściem | błąd z serwera; **brak**: osobny „Stół jest pełny” (PR #15) |
| Ustawienia | pseudonim, Dźwięk, Wibracje, rozmiar tekstu, język | `localStorage` (bez serwera) |
| Lobby gospodarza | 4 miejsca, boty, scenariusz 1–3 / losowy, „Stół testowy” tylko z `?test=1`, „Rozpocznij” nieaktywny bez 4 graczy | `miejsca`, `ty`, `gospodarz`, `scenariusz` |
| Lobby gracza | miejsca, scenariusz, „Jesteś przy stole…” | jw. |
| Jak grać | 5 bloków zasad, ikony kategorii → okno efektu | statyczne |
| Przygotowanie | **panel „Twoja wiedza” otwarty**, scenariusz, 1000 zł i Bloker, postacie GOTOWE/czeka, kategorie, „Gotowe” z cofnięciem, 60 s | `przygotowanie.pozostaloMs`, `przygotowanie.gotowi`, `mojaWiedza`, `scenariusz`; **brak**: wspólnik (PR #16) |

## Licytacja

| Ekran | Co widać | Dane |
|---|---|---|
| Runda 1 · pierwsza oferta | „Brak ofert · zacznij”, przyciski z pierwszą kwotą | `licytacja.cena = 0`, `najwyzsza = null` |
| Runda 1 | linia ceny, dymki, przebicia z ceną po przebiciu, timer, kafelki z Blokerem i wspólnikiem | `licytacja.{cena,najwyzsza,pozostaloMs,blokady}`, `gracze[].{gotowka,bloker,kolekcja}` |
| Bufor 1 s / Ktoś Cię uprzedził | po każdej zmianie ceny przyciski przygaszone 1 s z nowymi cenami; złoty napis tylko, gdy dotknięcie dotarło mimo to | błąd akcji; **brak**: koniec bufora w widoku (PR #16) |
| Za mało gotówki | przebicie ponad saldo nieaktywne „brak gotówki” | `gracze[ty].gotowka` vs `cena` |
| Wybór celu Blokera | cele ze złotą przerywaną obwódką, przebicia wstrzymane, czas biegnie, „Anuluj” | tylko klient + `blokady` (kto już zablokowany) |
| Blokada prowadzącego | zablokowany szary ze znakiem ⊘, jego dymek złoty, „{imie}: oferta zostaje w mocy”, timer 10 s | `blokady`, `najwyzsza`; **zasada w PR #16** |
| Cel już zablokowany | komunikat „Ten gracz jest już zablokowany…”, Bloker niezużyty, wybór trwa | błąd akcji `blokuj` |
| Blokada na Tobie | Twoja plakietka ze znakiem ⊘, Bloker „Zablokowano”, „Blokada na Tobie: X. Nie licytujesz tej karty.” | `blokady` |
| Inny gracz offline | szara plakietka, znacznik „offline” | `miejsca[].online` |
| Brak połączenia (własne) | bez okna: „Brak połączenia · łączę…”, „Twoje miejsce czeka”, przyciski nieaktywne | stan WebSocket |
| Panele: Wiedza, efekt („i”), karty gracza, Gra i ustawienia (na telefonie w poziomie panel zasłania Bartka i Dawida – świadomie; wspólnik jest w nagłówku Wiedzy) | panel z lewej (16:9, poziom) / arkusz od dołu (pion); cena, czas, przebicia i Bloker zostają widoczne | `mojaWiedza`, `gracze[k].kolekcja`, `scenariusz` |
| Wynik licytacji (3 s) | karta leci do zwycięzcy, panel wyniku, saldo po zapłacie, efekty | `wynik.{karty,zwyciezca,cena,efekty,pozostaloMs}` |
| Karta bez ofert | „Brak ofert · [karta] wychodzi z gry”, „Dalej za 3 s” | `wynik.zwyciezca = null` |
| Runda 2 · w ciemno | „W ciemno · max {saldo}”, pole, −50/−10, +50/+20/+10, „Złóż ofertę” | `licytacja.{rodzaj:'ciemno',zlozyli,mojaOferta}` |
| Runda 2 · potwierdzenie | „Oferta jest ostateczna”, „Wróć” / „Tak, złóż” | tylko klient |
| Runda 2 · oferta złożona | kwota z ✓, „Czekamy na…”, Bloker dalej dostępny | `zlozyli`, `mojaOferta` |
| Runda 2 · odsłonięcie | wszystkie kwoty, zwycięzca płaci raz | `wynik.oferty` |
| Runda 2 · wybór celu Blokera | czas bez zmian, „Złóż ofertę” wstrzymane | klient + `blokady` |
| Runda 2 · zablokowana | zamiast pola oferty wyjaśnienie | `blokady` |
| Dogrywka (w niej / bez Ciebie) | remisujący złoci, reszta „poza dogrywką”, „Bez blokad”; spoza dogrywki: „Dogrywka: X i Y”, przebicia wyłączone | `licytacja.{rodzaj:'dogrywka',uczestnicy,prog}` |
| Dogrywka · losowanie | obwódka krąży i staje, „Losowanie: X” | `wynik.losowanie`, `wynik.remis` |
| Runda 3 | para, druga karta rewersem | `licytacja.karty[i].zakryta` |
| Runda 3 · odkrycie (też bez ofert) | obie karty, panel z odkrytą kartą i efektami | `wynik.karty`, `wynik.efekty` |
| Komunikat przed rundą 1 (6 s) | „Zaczynamy”, opis rundy 1, bez dopłaty | `przerwa.{runda:1,poprzednia:null,doplata:0}` |
| Komunikat przed rundą 2 i 3 (6 s) | koniec rundy, dopłata, opis rundy; linia dopłaty tylko, gdy `doplata > 0` | `przerwa.{runda,poprzednia,doplata,pozostaloMs}` |
| Stół testowy | plakietka „STÓŁ TESTOWY”, „Skróty” (gospodarz) | tryb testowy z lobby |

## Koniec

| Ekran | Co widać | Dane |
|---|---|---|
| Rzut kostką (3 s) | zawsze (domena rzuca zawsze); linia „Twoje Unikaty” tylko, gdy masz Unikaty | `wynikKoncowy` (kostka) |
| Koniec partii (gospodarz / gracz; pełny remis: `koniec.remis`, wszyscy remisujący w złotym wierszu) | tabela 4 kolumn, „Szczegóły bonusów”, „Karty i ceny”, „Wartości kart”, „Następna partia” tylko gospodarz, **pasek ankiety pod tabelą** | `wynikKoncowy`, `mecz.wygrane`, `ankieta` |
| Szczegóły bonusów | na koniec / w grze, per gracz | `wynikKoncowy` (premie); **brak**: efekty z gry we wpisach `historia` |
| Karty i ceny | zakładka na gracza: runda, karty, zapłacono, wartość, różnica | `historia` + `tabelaWartosci` |
| Wartości kart | 30 kart, Twoje podświetlone, odłożone nieoznaczone | `tabelaWartosci` |
| Ankieta (5 stron + „Dzięki”) | skale, doświadczenie, niejasne (wielokrotny wybór), pola otwarte, podziękowanie | `ankieta` (status) |
| Potwierdzenie następnej partii | gospodarz, gdy ktoś wypełnia ankietę | **brak**: kto wypełnia ankietę (status ankiet innych graczy, bez treści) |
| Koniec meczu (też wspólna wygrana; gospodarz / gracz) | wygrane wszystkich, historia partii, „Nowy mecz” tylko gospodarz | `mecz.{wygrane,partie,zwyciezcy,koniec}` |

## Do dodania w serwerze (podsumowanie)

1. Wspólnik wspólnej karty wiedzy w `mojaWiedza` (PR #16).
2. Koniec bufora 1 s w `licytacja` (PR #16).
3. Komunikaty błędów dołączania (PR #15).
4. Usunięcie `pokazanaWiedza` i akcji `pokaz-wiedze` (PR #16).
5. Pole `efekty` we wpisie `historia` (dziś: runda, indeks, karty, zwycięzca, cena) – dla „Szczegółów bonusów · w grze”.
6. Przebicia +10/+20/+50 i kwoty co 10 (PR #14) – wszystkie kwoty w mockupie zakładają ten PR.
7. Pseudonim: domena zwraca „Wpisz pseudonim” dla pustego i ma `MAKS_PSEUDONIM = 20`; design używa jednego tekstu „Wpisz pseudonim (1–20 znaków).” – ujednolicić komunikat w domenie.
8. Status ankiet pozostałych graczy (tylko „wypełnia / gotowe”) dla potwierdzenia następnej partii.
