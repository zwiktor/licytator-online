# Słownik pojęć

Te same słowa w instrukcji, w rozmowie i w kodzie (`src/domain/`). Jeśli pojęcie się zmienia, zmieniamy je tu i w kodzie razem.

| Pojęcie | Znaczenie | W kodzie |
|---|---|---|
| Stół | Jedna rozgrywka dla 4 graczy pod 4-literowym kodem | `stol`, kod stołu |
| Miejsce | Jedno z 4 miejsc przy stole; miejsce 1 to gospodarz | `miejsca[0..3]` |
| Gospodarz | Gracz z miejsca 1: wybiera scenariusz i startuje partię | `czyGospodarz` |
| Mecz | Seria partii do 2 wygranych, maks. 5 partii | `mecz` |
| Partia | Rozdanie i 3 rundy jednego scenariusza | `partia` |
| Scenariusz | Wartości 30 kart, tabela wartości i karty wiedzy (1 Biedna aukcja, 2 Klasyczna, 3 Bogata) | `scenariusz` |
| Karta przedmiotu | Jedna z 30 kart: 6 kategorii po 5 kart | `karta` |
| Kategoria | Egipt, Inkowie, Słowianie, Polinezja, Orient, Unikaty | `kategoria` |
| Karty odłożone | 6 kart odłożonych na bok, nigdy nieujawnianych | `odlozone` |
| Runda 1 | 8 pojedynczych kart, licytacja jawna | `runda: 1` |
| Runda 2 | 4 pary odkryte, oferty w ciemno | `runda: 2` |
| Runda 3 | 4 pary z jedną kartą zakrytą, licytacja jawna, jedna cena za parę | `runda: 3` |
| Para | Dwie karty licytowane razem za jedną cenę | `para` |
| Licytacja jawna | Każda oferta restartuje timer 10 s; wygrywa nieprzebita oferta | `licytacjaJawna` |
| Oferta w ciemno | Runda 2: jedna oferta na gracza w 30 s, ujawniane naraz | `ofertaWCiemno` |
| Dogrywka | Remis najwyższych ofert w R2: licytacja jawna od kwoty remisowej, tylko remisujący | `dogrywka` |
| Oferta | Kwota gracza; od 50, nie wyższa niż jego gotówka | `oferta` |
| Podbicie | Nowa oferta wyższa o co najmniej 50 | `MIN_PODBICIE = 50` |
| Gotówka / żetony | Saldo gracza; start 1000, +500 przed R2 i R3; zawsze jawne | `gotowka` |
| Bloker | Karta postaci; raz na partię wyklucza gracza z bieżącej licytacji; w R2 tylko przed ogłoszeniem ofert | `bloker: "gotowy" \| "uzyty"` |
| Odświeżenie Blokera | Wygrana karta Słowian odwraca użytego Blokera na gotowego | `odswiez` |
| Karta wiedzy | Jawna karta z wartościami 5 kart jednej kategorii; specjalność albo wspólna; po 2 na gracza | `kartaWiedzy` |
| Efekt natychmiastowy | Inkowie (premia), Orient (strata innych), Słowianie (odświeżenie) | `efektNatychmiastowy` |
| Premia końcowa | Egipt, Polinezja, Unikaty (z rzutem k6) | `premiaKoncowa` |
| Wynik | Gotówka + wartości kart + premie; remis: więcej gotówki | `wynik` |
