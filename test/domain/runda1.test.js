// Scenariusze: rozdanie i runda 1 (strażnik zasad).
// Źródła: instrukcja gry > specyfikacja online > notatki projektu.
// Gracze A–D siedzą na miejscach 1–4. Kwoty z instrukcji; wartości kart z dokumentu
// „Scenariusze 1–3”. Wszystkie scenariusze czekają na zatwierdzenie (Bramka 1).

import { cecha, doZrobienia } from "../support/scenariusz.js";

cecha("Rozdanie", () => {
  // Zakładając: gospodarz wybrał scenariusz 2 (Klasyczna aukcja), przy stole siedzą A, B, C, D
  // Gdy: partia się zaczyna
  // Wtedy: talia ma 30 kart przedmiotów (6 kategorii po 5, LOT 01–30), 6 z nich to karty odłożone,
  //        a 24 pozostałe są podzielone: 8 na rundę 1, 8 (4 pary) na rundę 2, 8 (4 pary) na rundę 3;
//        każda karta LOT 01–30 jest w dokładnie jednym z tych miejsc
  doZrobienia("Talia 30 kart dzieli się na 6 kart odłożonych i 24 karty rund: 8, 4 pary i 4 pary");

  // Zakładając: dwa stoły startują z tym samym ziarnem losowości i scenariuszem 2
  // Gdy: oba wykonują rozdanie
  // Wtedy: karty odłożone i kolejność kart w rundach są identyczne; przy innym ziarnie się różnią
  doZrobienia("Tasowanie talii zależy tylko od ziarna losowości");

  // Zakładając: scenariusz 2, A–D na miejscach 1–4
  // Gdy: partia się zaczyna
  // Wtedy: każdy gracz ma 1000 gotówki, gotowego Blokera i 0 kart przedmiotów
  doZrobienia("Każdy gracz zaczyna z gotówką 1000 i gotowym Blokerem");

  // Zakładając: scenariusz 2 (gracz 1: Inkowie + wspólna Unikaty, gracz 2: Orient + wspólna Unikaty,
  //             gracz 3: Egipt + wspólna Polinezja, gracz 4: Słowianie + wspólna Polinezja)
  // Gdy: partia się zaczyna
  // Wtedy: każdy gracz dostaje dokładnie 2 karty wiedzy (specjalność i wspólną) jednego numeru gracza
  //        ze scenariusza; 4 numery graczy są przydzielone 4 różnym miejscom
  doZrobienia("Każdy gracz dostaje dwie karty wiedzy jednego gracza ze scenariusza");

  // Zakładając: partia się zaczęła
  // Gdy: rozdanie się kończy
  // Wtedy: trwa runda 1, odkryta jest pierwsza z 8 kart rundy 1 i zaczyna się jej licytacja jawna
  doZrobienia("Po rozdaniu zaczyna się runda 1 od odkrycia pierwszej karty");
});

cecha("Runda 1: licytacja jawna", () => {
  // Zakładając: odkryta karta Inkowie 2 (Kipu), brak ofert, A ma 1000
  // Gdy: A składa ofertę 50
  // Wtedy: najwyższa oferta to 50 (A)
  doZrobienia("Pierwsza oferta może wynosić 50, czyli tyle co cena wywoławcza");

  // Zakładając: odkryta karta, brak ofert, A ma 1000
  // Gdy: A składa ofertę 40
  // Wtedy: oferta zostaje odrzucona, bo cena wywoławcza to 50; ofert nadal brak
  doZrobienia("Oferta niższa niż cena wywoławcza 50 jest odrzucana");

  // Zakładając: trwa licytacja karty, A ma 1000, najwyższa oferta to 200 (B)
  // Gdy: A podbija do 230
  // Wtedy: oferta zostaje odrzucona, bo minimalne podbicie to 50; najwyższa oferta nadal 200 (B)
  doZrobienia("Podbicie musi być wyższe o co najmniej 50");

  // Zakładając: najwyższa oferta to 200 (B), A ma 1000
  // Gdy: A podbija do 275 (o 75, ale nie wielokrotność 50)
  // Wtedy: oferta zostaje odrzucona, bo kwoty są wielokrotnościami 50 (wątpliwość: do zatwierdzenia)
  doZrobienia("Oferta musi być wielokrotnością 50");

  // Zakładając: najwyższa oferta to 600 (B), A ma 700
  // Gdy: A podbija do 750
  // Wtedy: oferta zostaje odrzucona, bo przekracza gotówkę A; najwyższa oferta nadal 600 (B)
  doZrobienia("Oferta wyższa niż gotówka gracza jest odrzucana");

  // Zakładając: najwyższa oferta to 600 (B), A ma 650
  // Gdy: A podbija do 650
  // Wtedy: oferta jest przyjęta; najwyższa oferta to 650 (A)
  doZrobienia("Oferta równa całej gotówce gracza jest dozwolona");

  // Zakładając: najwyższa oferta to 300 (A)
  // Gdy: A podbija własną ofertę do 350
  // Wtedy: oferta zostaje odrzucona, bo A już prowadzi (wątpliwość: do zatwierdzenia)
  doZrobienia("Gracz z najwyższą ofertą nie podbija sam siebie");

  // Zakładając: najwyższa oferta to 200 (A); B i C wysyłają ofertę 250 w tej samej chwili
  // Gdy: serwer przyjmuje najpierw ofertę B, potem C
  // Wtedy: wygrywa kolejność przyjęcia: najwyższa oferta to 250 (B), oferta C zostaje odrzucona,
  //        bo nie jest wyższa o 50 od 250
  doZrobienia("Z dwóch równych ofert w tej samej chwili liczy się ta przyjęta pierwsza");
});

cecha("Runda 1: timer i koniec licytacji", () => {
  // Zakładając: odkryto kartę Egipt 3 o czasie t = 0, nikt nie licytuje
  // Gdy: mija 10 s
  // Wtedy: karta wychodzi z gry (nikt jej nie dostaje, nie wraca do talii), gotówka graczy bez zmian
  doZrobienia("Karta, na którą nikt nie licytuje przez 10 s od odkrycia, wychodzi z gry");

  // Zakładając: odkryto kartę o t = 0, A składa ofertę 100 o t = 7 s
  // Gdy: mija t = 12 s
  // Wtedy: licytacja trwa nadal, bo oferta A zrestartowała timer do 10 s (koniec o t = 17 s)
  doZrobienia("Każda przyjęta oferta restartuje timer 10 s");

  // Zakładając: najwyższa oferta 300 (B) złożona o t = 4 s; o t = 9 s A wysyła odrzuconą ofertę 320
  // Gdy: mija t = 14 s
  // Wtedy: licytacja się kończy; odrzucona oferta nie restartuje timera
  doZrobienia("Odrzucona oferta nie restartuje timera");

  // Zakładając: najwyższa oferta to 450 (C), B ma 1000, C ma 800
  // Gdy: mija 10 s bez nowej oferty
  // Wtedy: karta trafia do kolekcji C, C płaci 450 do banku i ma 350; gotówka pozostałych bez zmian,
//        także B, który wcześniej oferował 400
  doZrobienia("Po 10 s bez przebicia karta trafia do gracza z najwyższą ofertą, który płaci ją bankowi");

  // Zakładając: licytacja karty nr 3 rundy 1 skończyła się wygraną C
  // Gdy: serwer rozlicza wynik
  // Wtedy: najpierw płatność, potem efekt natychmiastowy, dopiero potem odkrywa się karta nr 4
  doZrobienia("Następna karta jest odkrywana dopiero po rozliczeniu płatności i efektu");
});

cecha("Runda 1: efekty natychmiastowe", () => {
  // Zakładając: A nie ma kart Inków, ma 1000
  // Gdy: A wygrywa Inkowie 4 za 300
  // Wtedy: A płaci 300 i dostaje z banku 50 (pierwsza karta Inków), ma 750
  doZrobienia("Pierwsza wygrana karta Inków daje premię 50");

  // Zakładając: A ma już 1 kartę Inków, ma 700
  // Gdy: A wygrywa Inkowie 1 za 200
  // Wtedy: A dostaje premię 100 (druga karta Inków, nie numer karty w kategorii), ma 600
  doZrobienia("Premia Inków zależy od liczby kart Inków w kolekcji, a nie od numeru karty");

  // Zakładając: A ma 4 karty Inków i 500 gotówki
  // Gdy: A wygrywa piątą kartę Inków za 500
  // Wtedy: A płaci 500 (ma 0) i dostaje premię 800, ma 800
  doZrobienia("Piąta karta Inków daje premię 800, nawet gdy gracz zapłacił całą gotówkę");

  // Zakładając: B ma już 2 karty Orientu; A 1000, C 1000, D 1000
  // Gdy: B wygrywa trzecią kartę Orientu
  // Wtedy: A, C i D tracą po 150 na rzecz banku (kolejne karty: 50, 100, 150, 200, 250); B nic nie traci
  doZrobienia("Strata z Orientu rośnie z liczbą kart Orientu zwycięzcy: 50, 100, 150, 200, 250");

  // Zakładając: B ma już 1 kartę Orientu; A ma 70, C ma 0, D ma 500
  // Gdy: B wygrywa drugą kartę Orientu (strata 100)
  // Wtedy: A traci 70 i ma 0, C ma nadal 0, D ma 400; nikt nie schodzi poniżej zera, bank nie dopłaca
  doZrobienia("Gracz z mniejszą gotówką niż strata z Orientu traci wszystko, ale nie schodzi poniżej zera");

  // Zakładając: C ma użytego Blokera
  // Gdy: C wygrywa Słowianie 3
  // Wtedy: Bloker C jest znów gotowy i wszyscy dostają informację o odświeżeniu
//        (gdy Bloker był gotowy, karta Słowian nic nie zmienia; Bloker nie kumuluje się)
  doZrobienia("Wygrana karta Słowian odświeża użytego Blokera");
});

cecha("Runda 1: Bloker", () => {
  // Zakładając: trwa licytacja, najwyższa oferta to 200 (B), A ma gotowego Blokera
  // Gdy: A blokuje D
  // Wtedy: D wypada z tej licytacji, Bloker A jest użyty, wszyscy widzą, kto kogo zablokował
  doZrobienia("Blokada wyklucza wskazanego gracza z bieżącej licytacji i zużywa Blokera");

  // Zakładając: D jest zablokowany w licytacji karty nr 2, najwyższa oferta 200 (B)
  // Gdy: D składa ofertę 300
  // Wtedy: oferta zostaje odrzucona
  doZrobienia("Zablokowany gracz nie może licytować w tej licytacji");

  // Zakładając: D jest zablokowany w licytacji karty nr 2 i ma gotowego Blokera
  // Gdy: D próbuje zablokować A
  // Wtedy: blokada zostaje odrzucona, Bloker D zostaje gotowy
//        (tak samo odrzucana jest blokada samego siebie, już zablokowanego gracza i poza trwającą licytacją)
  doZrobienia("Zablokowany gracz nie może blokować w tej licytacji");

  // Zakładając: D był zablokowany w licytacji karty nr 2
  // Gdy: odkryta zostaje karta nr 3
  // Wtedy: D licytuje normalnie; blokada dotyczy tylko jednej licytacji
  doZrobienia("Blokada obowiązuje tylko do końca bieżącej licytacji");

  // Zakładając: oferty w licytacji: 100 (A), 150 (C), 250 (B); najwyższa 250 (B), timer pokazuje 3 s
  // Gdy: D blokuje B
  // Wtedy: wszystkie oferty B przestają się liczyć, najwyższą ofertą znów jest 150 (C),
  //        a timer startuje od 10 s (wątpliwość: do zatwierdzenia)
  doZrobienia("Blokada gracza z najwyższą ofertą przywraca najwyższą ofertę pozostałych graczy");

  // Zakładając: jedyną ofertą w licytacji jest 100 (B)
  // Gdy: A blokuje B
  // Wtedy: licytacja nie ma ofert, timer startuje od 10 s; bez nowej oferty karta wychodzi z gry
  doZrobienia("Blokada jedynego licytującego zostawia licytację bez ofert");

  // Zakładając: karta właśnie odkryta, brak ofert
  // Gdy: A blokuje C
  // Wtedy: blokada jest przyjęta; C nie licytuje tej karty
  doZrobienia("Blokować można też przed pierwszą ofertą");

  // Zakładając: A użył Blokera w licytacji karty nr 2, a w karcie nr 5 wygrał Słowianie 4
  // Gdy: w licytacji karty nr 6 A blokuje D
  // Wtedy: blokada jest przyjęta, Bloker A znów jest użyty
  doZrobienia("Odświeżony Bloker można użyć jeszcze raz");
});

cecha("Runda 1: gracz offline", () => {
  // Zakładając: D jest rozłączony, trwa licytacja karty, A składa ofertę 100
  // Gdy: mija 10 s
  // Wtedy: karta trafia do A; gra nie czeka na D, nie ma pasa, pauzy ani bota
  doZrobienia("Gra toczy się dalej bez gracza, który jest offline");

  // Zakładając: najwyższa oferta to 300 (D), D się rozłącza
  // Gdy: mija 10 s bez przebicia
  // Wtedy: karta trafia do D, D płaci 300, efekt kategorii działa normalnie
  doZrobienia("Najwyższa oferta gracza, który się rozłączył, zostaje ważna");

  // Zakładając: D był offline w czasie licytacji kart nr 3 i 4
  // Gdy: D wraca w licytacji karty nr 5
  // Wtedy: D siedzi na swoim miejscu z aktualną gotówką, kartami i Blokerem i może licytować kartę nr 5
  doZrobienia("Gracz, który wraca, licytuje od bieżącej karty z aktualnym stanem");
});

cecha("Koniec rundy 1", () => {
  // Zakładając: trwa licytacja ósmej karty rundy 1
  // Gdy: licytacja się kończy i efekt zostaje rozliczony
  // Wtedy: runda 1 się kończy i zaczyna się runda 2
  doZrobienia("Po ósmej karcie runda 1 się kończy");

  // Zakładając: po rundzie 1 A ma 350, B 0, C 1200, D 800
  // Gdy: zaczyna się runda 2
  // Wtedy: każdy dostaje dopłatę 500: A 850, B 500, C 1700, D 1300
  doZrobienia("Przed rundą 2 każdy gracz dostaje dopłatę 500");

  // Zakładając: w rundzie 1 trzy karty wyszły z gry bez ofert
  // Gdy: zaczyna się runda 2
  // Wtedy: runda 2 ma nadal swoje 4 pary z rozdania; karty z gry nie wracają ani nie są dobierane
  doZrobienia("Karty, które wyszły z gry, nie są zastępowane");

  // Zakładając: A użył Blokera w rundzie 1 i nie wygrał Słowian
  // Gdy: zaczyna się runda 2
  // Wtedy: Bloker A jest nadal użyty; nowa runda go nie odświeża
  doZrobienia("Nowa runda nie odświeża Blokera");
});

cecha("Widok gracza w rundzie 1", () => {
  // Zakładając: trwa runda 1 scenariusza 2
  // Gdy: A dostaje swój widok
  // Wtedy: widok nie zawiera wartości żadnej karty przedmiotu poza tymi z kart wiedzy A
  //        (ani tabeli wartości scenariusza)
  doZrobienia("Gracz nie widzi wartości kart spoza swoich kart wiedzy");

  // Zakładając: trwa runda 1
  // Gdy: dowolny gracz dostaje swój widok
  // Wtedy: widok nie zawiera tożsamości 6 kart odłożonych (widać najwyżej ich liczbę)
  doZrobienia("Karty odłożone nie trafiają do żadnego widoku");

  // Zakładając: trwa licytacja karty nr 3 rundy 1
  // Gdy: A dostaje swój widok
  // Wtedy: widok zawiera karty nr 1–3 (odkryte), ale nie zawiera kart nr 4–8 ani kart rund 2 i 3
  doZrobienia("Gracz nie widzi kart, które nie zostały jeszcze odkryte");

  // Zakładając: B nie pokazał nikomu swoich kart wiedzy
  // Gdy: A dostaje swój widok
  // Wtedy: widok A nie zawiera kart wiedzy B (ani ich kategorii, ani wartości)
  doZrobienia("Gracz nie widzi cudzych kart wiedzy, dopóki ich nie pokazano");

  // Zakładając: B pokazuje swoją kartę specjalności graczom A i C
  // Gdy: A, C i D dostają swoje widoki
  // Wtedy: A i C widzą tę kartę B, D jej nie widzi; karta wspólna B pozostaje ukryta przed wszystkimi
  doZrobienia("Pokazana karta wiedzy trafia tylko do wybranych graczy");

  // Zakładając: A ma 750, B 1000, C 350, D 900; B i D mają użytych Blokerów
  // Gdy: A dostaje swój widok
  // Wtedy: widzi gotówkę wszystkich czterech graczy, stan Blokera każdego, zdobyte karty każdego
  //        (wg kategorii), bieżącą kartę, najwyższą ofertę z autorem i pozostały czas timera
  doZrobienia("Gracz widzi gotówkę, Blokery i zdobyte karty wszystkich graczy");
});
