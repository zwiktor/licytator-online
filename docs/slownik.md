# Słownik pojęć

Te same słowa w instrukcji, w rozmowie i w kodzie (`src/domain/`). Jeśli pojęcie się zmienia, zmieniamy je tu i w kodzie razem.

| Pojęcie | Znaczenie | W kodzie |
|---|---|---|
| Stół | Jedna rozgrywka dla 4 graczy pod 4-literowym kodem | `stol`, kod stołu |
| Miejsce | Jedno z 4 miejsc przy stole; miejsce 1 to gospodarz | `miejsca[0..3]` |
| Gospodarz | Gracz z miejsca 1: wybiera scenariusz, dosadza boty, startuje partię i kolejne partie meczu | `czyGospodarz` |
| Bot | Testowy gracz na miejscach 2–4: jedna losowa oferta 100–300 na kartę lub parę, nie blokuje | `miejsca[i].bot` |
| Mecz | Seria partii do 2 wygranych, maks. 5 partii; kilka osób z drugą wygraną naraz = wspólne zwycięstwo | `mecz` |
| Partia | Rozdanie, przygotowanie i 3 rundy jednego scenariusza | `partia` |
| Przygotowanie | Minuta po rozdaniu na karty wiedzy; kończy się wcześniej, gdy wszyscy są gotowi | `przygotowanie`, akcje `gotowy` i `cofnij-gotowosc` |
| Przerwa | 6-sekundowy komunikat przed każdą rundą: koniec poprzedniej, dopłata, opis następnej | `przerwa` |
| Scenariusz | Wartości 30 kart, tabela wartości i karty wiedzy (1 Biedna aukcja, 2 Klasyczna, 3 Bogata) | `scenariusz` |
| Karta przedmiotu | Jedna z 30 kart: 6 kategorii po 5 kart | `karta` |
| Kategoria | Egipt, Inkowie, Słowianie, Polinezja, Orient, Unikaty | `kategoria` |
| Karty odłożone | 6 kart odłożonych na bok; serwer nigdy nie zdradza, które to były | `odlozone` |
| Runda 1 | 8 pojedynczych kart, licytacja jawna | `runda: 1` |
| Runda 2 | 4 pary odkryte, oferty w ciemno | `runda: 2` |
| Runda 3 | 4 pary, druga karta zakryta do końca licytacji, licytacja jawna, jedna cena za parę | `runda: 3`, `licytacja.zakryta` |
| Para | Dwie karty licytowane razem za jedną cenę | `para` |
| Licytacja jawna | Każda oferta restartuje timer 10 s; wygrywa nieprzebita oferta | `rodzaj: "jawna"` |
| Przebij | Jedyny przycisk licytacji jawnej: cena + 50 (pierwsza oferta 50); gdy ktoś był szybszy – „Ktoś Cię uprzedził” | akcja `przebij` |
| Bufor | 1 s po każdej zmianie ceny, w której przebicie jest odrzucane („Ktoś Cię uprzedził”) | `koniecBufora`, w widoku `licytacja.buforMs` |
| Cena | Kwota najwyższej oferty w licytacji jawnej; blokada jej nie zmienia | `cena` |
| Prowadzący | Gracz z najwyższą ofertą, także zablokowany w trakcie prowadzenia; bierze kartę, gdy nikt nie przebije | `najwyzsza` |
| Oferta w ciemno | Runda 2: jedna ostateczna oferta na gracza; ujawnienie po 30 s albo gdy oferty złożyli wszyscy, którzy mogą | `rodzaj: "ciemno"` |
| Dogrywka | Remis najwyższych ofert w R2: licytacja jawna od kwoty remisowej, tylko remisujący; bez przebicia losowanie | `rodzaj: "dogrywka"` |
| Oferta | Kwota gracza; od 50, nie wyższa niż jego gotówka | `oferta` |
| Podbicie | Nowa oferta wyższa o co najmniej 50 | `MIN_PODBICIE = 50` |
| Gotówka / żetony | Saldo gracza; start 1000, +500 przed R2 i R3; zawsze jawne | `gotowka` |
| Bloker | Karta postaci; raz na partię wyklucza gracza z bieżącej licytacji; w licytacji jawnej odnawia timer, cena zostaje; w R2 tylko przed ujawnieniem; jednego gracza nie blokuje się dwa razy | `bloker: "gotowy" \| "uzyty"` |
| Odświeżenie Blokera | Wygrana karta Słowian odwraca użytego Blokera na gotowego | `odswiez` |
| Karta wiedzy | Jawna karta z wartościami 5 kart jednej kategorii; specjalność albo wspólna; po 2 na gracza | `kartaWiedzy` |
| Efekt natychmiastowy | Inkowie (premia), Orient (strata innych), Słowianie (odświeżenie) | `efektNatychmiastowy` |
| Premia końcowa | Egipt, Polinezja, Unikaty (z jednym wspólnym rzutem k6) | `wynikPartii` |
| Wynik | Gotówka + wartości kart + premie; remis: więcej gotówki; pełny remis: wygrywają wszyscy remisujący | `wynikKoncowy` |
