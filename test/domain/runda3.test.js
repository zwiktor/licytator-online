// Scenariusze: runda 3 (strażnik zasad, do zatwierdzenia przez Wiktora).
// Źródła: instrukcja gry > specyfikacja online > notatki projektu.
// Przyjęte z rund 1–2 (zatwierdzone): licytacja jawna jak w R1 (timer 10 s restartowany
// ofertą, cena wywoławcza 50, podbicie ≥ 50, kwoty co 50, ≤ gotówka, bez podbijania siebie,
// brak ofert → wychodzi z gry); Bloker jak w R1; w parze R3 zakryta jest DRUGA karta;
// najpierw płatność, potem efekty karta po karcie w kolejności kart w parze; ekran wyniku 3 s;
// gracz offline po prostu nie licytuje; bot: jedna oferta 100–300 co 50 po 1–4 s od odkrycia.
// Gracze A–D = miejsca 1–4. Para = [odkryta, zakryta] w kolejności z rozdania.
// Kwoty w przykładach: gotówka po dopłacie przed R3, chyba że podano inaczej.

import { cecha, doZrobienia } from "../support/scenariusz.js";

cecha("Runda 3: start rundy", () => {
  // Zakładając: koniec rundy 2, dopłata 500 wypłacona, pierwsza para R3 z rozdania to [Inkowie 2, Orient 4]
  // Gdy: zaczyna się runda 3
  // Wtedy: odkryta jest tylko Inkowie 2, druga karta leży zakryta; rusza timer 10 s (nie 30 s jak w R2)
  doZrobienia("Runda 3 zaczyna się od pierwszej pary z rozdania: pierwsza karta odkryta, druga zakryta");

  // Zakładając: pierwsza para R3 odkryta o t = 0
  // Gdy: A składa 100 o t = 2 s
  // Wtedy: wszyscy od razu widzą najwyższą ofertę 100 (A); nie ma zbierania ofert w ciemno ani dogrywki
  doZrobienia("Parę w rundzie 3 licytuje się jawnie, a nie w ciemno");

  // Zakładając: para nr 1 R3 wygrana przez B o t = 14 s
  // Gdy: mijają 3 s ekranu wyniku
  // Wtedy: odkrywa się para nr 2 (jej pierwsza karta), pary nr 3 i 4 dalej nieznane
  doZrobienia("Pary rundy 3 odkrywa się po kolei, następną dopiero po ekranie wyniku");
});

cecha("Runda 3: zakryta karta", () => {
  // Zakładając: para [Inkowie 2, Orient 4] na licytacji
  // Gdy: gracz patrzy na stół
  // Wtedy: o drugiej karcie wie tylko, że jest; bez LOT, nazwy, kategorii, numeru w kategorii i koloru
  //        (LOT jednoznacznie wskazuje kategorię i numer, więc też jest ukryty)
  doZrobienia("O zakrytej karcie gracze wiedzą tylko, że jest w parze");

  // Zakładając: para [Inkowie 2, Orient 4], C wygrywa za 400 o t = 12 s
  // Gdy: timer dochodzi do zera
  // Wtedy: Orient 4 zostaje odkryty wszystkim graczom tuż po końcu licytacji, przed rozliczeniem efektów
  doZrobienia("Zakrytą kartę odkrywa się wszystkim zaraz po końcu licytacji");

  // Zakładając: para [Egipt 1, Unikaty 5], nikt nie licytuje
  // Gdy: mija 10 s od odkrycia
  // Wtedy: Unikaty 5 zostaje odkryta wszystkim, obie karty wychodzą z gry, gotówka bez zmian
  doZrobienia("Zakrytą kartę pary bez ofert też się odkrywa, a para wychodzi z gry w całości");

  // Zakładając: dwa stoły z tym samym ziarnem i scenariuszem 2
  // Gdy: oba dochodzą do rundy 3, na jednym przebieg licytacji R1–R2 jest inny
  // Wtedy: zakryte karty R3 są te same: ustala je rozdanie, nie przebieg licytacji ani chwila odkrycia
  doZrobienia("Zakryta karta jest ustalona przy rozdaniu");

  // Zakładając: B ma specjalność Orient (wartości 5 kart Orientu), na licytacji para [Inkowie 2, Orient 4]
  // Gdy: B patrzy na swoje karty wiedzy albo pokazuje kartę Orientu innym
  // Wtedy: karta wiedzy nie oznacza żadnej wartości jako „zakryta karta” – widać tylko 5 wartości jak zwykle
  doZrobienia("Karta wiedzy nie wskazuje, której karty dotyczy zakryta karta");
});

cecha("Runda 3: licytacja jawna pary", () => {
  // Zakładając: A ma 1200, para [Egipt 3, Polinezja 2]
  // Gdy: A wygrywa ofertą 600
  // Wtedy: A płaci 600 raz i ma 600; obie karty trafiają do kolekcji A
  doZrobienia("Zwycięzca płaci jedną cenę za obie karty pary");

  // Zakładając: para R3 odkryta, B ma 650
  // Gdy: B składa 30; potem A 100; potem B 120, 125, 700 i 150
  // Wtedy: odrzucone 30 (poniżej 50), 120 (podbicie < 50), 125 (nie co 50), 700 (ponad gotówkę 650); 150 przyjęte
  doZrobienia("Oferty w rundzie 3 podlegają tym samym regułom kwot co w rundzie 1");

  // Zakładając: para odkryta o t = 0, A składa 100 o t = 8 s, C 200 o t = 15 s
  // Gdy: mija t = 24 s  Wtedy: licytacja trwa; o t = 25 s para trafia do C za 200
  doZrobienia("Każda przyjęta oferta na parę restartuje timer 10 s");

  // Zakładając: najwyższa oferta to 300 (D)
  // Gdy: D składa 350
  // Wtedy: oferta odrzucona, najwyższa zostaje 300 (D), timer bez restartu
  doZrobienia("Gracz z najwyższą ofertą na parę nie podbija sam siebie");
});

cecha("Runda 3: efekty pary", () => {
  // Zakładając: para [Inkowie 1, Orient 2], B ma 1 kartę Orientu i 0 Inków, B wygrywa za 300
  // Gdy: kończy się licytacja
  // Wtedy: zdarzenia po kolei: odkrycie zakrytej karty, wygrana (płatność 300), premia Inków 50, strata Orientu 100
  doZrobienia("Najpierw odkrycie zakrytej karty, potem płatność, potem efekty karta po karcie");

  // Zakładając: A ma 1 kartę Inków i 900 gotówki, para [Inkowie 2, Inkowie 4] (druga zakryta)
  // Gdy: A wygrywa za 500
  // Wtedy: A płaci 500 (400), dostaje premię 100 za drugą kartę Inków i 200 za trzecią (zakrytą) → 700
  doZrobienia("Zakryta karta Inków daje premię według liczby kart Inków w kolekcji");

  // Zakładając: para [Egipt 1, Orient 3] (zakryty Orient), B ma 1 kartę Orientu; A 800, C 60, D 0
  // Gdy: B wygrywa za 250
  // Wtedy: B ma już 2 karty Orientu: A traci 100 (700), C traci 60 (0), D zostaje na 0
  doZrobienia("Zakryta karta Orientu zabiera innym graczom, nie poniżej zera");

  // Zakładając: C użył Blokera w tej licytacji, para [Polinezja 1, Słowianie 3] (zakryci Słowianie)
  // Gdy: C wygrywa parę
  // Wtedy: Bloker C wraca do stanu „gotowy” i jest gotowy na następną parę R3
  doZrobienia("Zakryta karta Słowian odświeża Blokera zwycięzcy");

  // Zakładając: para [Unikaty 2, Egipt 5], D wygrywa za 450
  // Gdy: kończy się licytacja
  // Wtedy: D płaci 450, obie karty w kolekcji D, brak efektów natychmiastowych (premie końcowe: następny cykl)
  doZrobienia("Zakryta karta bez efektu natychmiastowego trafia tylko do kolekcji");
});

cecha("Runda 3: Bloker", () => {
  // Zakładając: para odkryta o t = 0, A złożył 200 o t = 3 s
  // Gdy: C blokuje A o t = 9 s
  // Wtedy: timer wraca do 10 s, licytacja kończy się najwcześniej o t = 19 s
  doZrobienia("Blokada w rundzie 3 działa w dowolnym momencie licytacji i restartuje timer");

  // Zakładając: A 400, B 300 na parę [Orient 1, Egipt 2]
  // Gdy: C blokuje A i nikt więcej nie licytuje
  // Wtedy: najwyższa oferta to 300 (B); B wygrywa parę za 300, A nie płaci
  doZrobienia("Oferty zablokowanego przestają się liczyć także w licytacji pary");

  // Zakładając: A użył Blokera w R1, w R2 wygrał kartę Słowian (Bloker odświeżony)
  // Gdy: w R3 A blokuje D
  // Wtedy: blokada przyjęta, Bloker A znów „użyty”
  doZrobienia("Bloker odświeżony we wcześniejszej rundzie można użyć w rundzie 3");

  // Zakładając: licytacja pary nr 1 R3 się skończyła, trwa ekran wyniku (3 s)
  // Gdy: B próbuje zablokować D
  // Wtedy: blokada odrzucona, Bloker B nadal gotowy
  doZrobienia("Między licytacjami par blokować nie można");
});

cecha("Runda 3: gracz offline i boty", () => {
  // Zakładając: D jest offline od początku rundy 3, A składa 200
  // Gdy: mija 10 s
  // Wtedy: para trafia do A, gra przechodzi do następnej pary bez czekania na D
  doZrobienia("Gra toczy się dalej bez gracza, który jest offline w rundzie 3");

  // Zakładając: para [Słowianie 2, zakryta], najwyższa 350 (B), zostało 6 s
  // Gdy: D wraca do stołu
  // Wtedy: D widzi Słowianie 2, zakrytą kartę bez szczegółów, najwyższą ofertę 350 (B) i 6 s; może licytować
  doZrobienia("Gracz, który wraca w trakcie licytacji pary, widzi stan bez zakrytej karty");

  // Zakładając: boty na miejscach 2–4, para R3 odkryta o t = 0
  // Gdy: mija 10 s bez ofert człowieka
  // Wtedy: każdy bot złożył najwyżej jedną ofertę 100–300 co 50 po 1–4 s; bot nie licytuje, gdy kwota
  //        nie przebija najwyższej o 50 albo przekracza jego gotówkę
  doZrobienia("Bot rzuca na parę rundy 3 jedną ofertę jak na kartę rundy 1");

  // Zakładając: dwa stoły z botami, to samo ziarno, w parze nr 1 R3 inna zakryta karta (ustawiona w teście)
  // Gdy: boty planują oferty
  // Wtedy: plany i oferty botów są identyczne – bot nie zna zakrytej karty i nie blokuje
  doZrobienia("Plan bota nie zależy od zakrytej karty");
});

cecha("Koniec rundy 3", () => {
  // Zakładając: trwa licytacja czwartej pary rundy 3
  // Gdy: kończy się licytacja i mijają 3 s ekranu wyniku
  // Wtedy: koniec licytacji w partii, zdarzenie „koniec-rundy”, etap „koniec partii”; brak dopłaty i kolejnej pary
  doZrobienia("Po czwartej parze runda 3 się kończy i partia przechodzi do etapu „koniec partii”");

  // Zakładając: partia przeszła do etapu „koniec partii”
  // Gdy: gracz A patrzy na widok
  // Wtedy: widzi tabelę wartości wszystkich 30 kart scenariusza; nie widzi, które 6 kart było odłożonych
  doZrobienia("Po rundzie 3 wszyscy dostają tabelę wartości, ale nie listę kart odłożonych");

  // Zakładając: etap „koniec partii”
  // Gdy: A składa ofertę 100, B blokuje C
  // Wtedy: oferta i blokada odrzucone, gotówka i Blokery bez zmian
  doZrobienia("Po końcu rundy 3 nie można licytować ani blokować");
});

cecha("Widok gracza w rundzie 3", () => {
  // Zakładając: para [Inkowie 2, Orient 4] na licytacji, A–D składają oferty, C blokuje B
  // Gdy: zbieramy widoki A–D oraz wszystkie zdarzenia od odkrycia pary do końca timera
  // Wtedy: LOT 24 (Orient 4) ani jego nazwa nie występuje w żadnym widoku ani zdarzeniu; zakryta karta to tylko znacznik
  doZrobienia("Zakryta karta nie trafia do żadnego widoku ani zdarzenia przed końcem licytacji");

  // Zakładając: licytacja pary [Inkowie 2, Orient 4] się skończyła (wygrana albo wyjście z gry)
  // Gdy: gracze dostają wynik
  // Wtedy: widok wyniku i zdarzenie odkrycia pokazują Orient 4 wszystkim czterem graczom
  doZrobienia("Po końcu licytacji zakryta karta jest w widoku i zdarzeniu u wszystkich");

  // Zakładając: trwa licytacja pary nr 2 rundy 3
  // Gdy: A patrzy na widok
  // Wtedy: nie widzi żadnej karty par nr 3 i 4, także ich pierwszych kart
  doZrobienia("Gracz nie widzi par rundy 3, które nie zostały jeszcze odkryte");

  // Zakładając: zakryta karta pary nr 1 została już odkryta, trwa ekran wyniku
  // Gdy: A patrzy na widok
  // Wtedy: wartości kart widzi tylko ze swoich dwóch kart wiedzy (10 wartości), tabeli wartości jeszcze nie
  doZrobienia("Odkrycie zakrytej karty nie ujawnia jej wartości przed końcem partii");
});
