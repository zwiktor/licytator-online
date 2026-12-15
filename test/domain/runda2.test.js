// Scenariusze: runda 2 (strażnik zasad, czekają na zatwierdzenie Wiktora – Bramka 1).
// Źródła: instrukcja gry > specyfikacja online > notatki projektu.
// Gracze A–D siedzą na miejscach 1–4. Para = [pierwsza karta, druga karta] w kolejności z rozdania.
// Scenariusze oznaczone „(propozycja)” zależą od wątpliwości z raportu strażnika.

import { cecha, doZrobienia } from "../support/scenariusz.js";

cecha("Runda 2: start rundy", () => {
  // Zakładając: koniec rundy 1, rozdanie przygotowało 4 pary rundy 2
  // Gdy: zaczyna się runda 2 (po dopłacie 500)
  // Wtedy: odkryta jest pierwsza para z rozdania (obie karty jawne), indeks pary 0, brak ofert
  doZrobienia("Runda 2 zaczyna się od odkrycia pierwszej pary z rozdania");

  // Zakładając: para Inkowie 2 + Złota lama (Inkowie 4) odkryta o t = 0
  // Gdy: mija 29,999 s bez ofert
  // Wtedy: zbieranie ofert trwa, każdy widzi pozostały czas 30 s liczony od odkrycia (jeden wspólny timer)
  doZrobienia("Po odkryciu pary wszyscy mają wspólne 30 s na oferty w ciemno");

  // Zakładając: trwa zbieranie ofert do pary nr 1
  // Wtedy: gracze widzą tylko bieżącą parę; pary nr 2–4 nie są odkryte
  doZrobienia("Pary odkrywa się po kolei, jedna na raz");
});

cecha("Runda 2: oferty w ciemno", () => {
  // Zakładając: odkryta para Egipt 2 + Orient 4, A ma 1500
  // Gdy: A składa ofertę w ciemno 400
  // Wtedy: oferta przyjęta; inni widzą tylko, że A złożył ofertę, bez kwoty
  doZrobienia("Oferta w ciemno jest ukryta przed innymi do ujawnienia");

  // Zakładając: A ma 1500  Gdy: A składa 40, potem 275  Wtedy: obie odrzucone (od 50, wielokrotność 50)
  doZrobienia("Oferta w ciemno musi wynosić co najmniej 50 i być wielokrotnością 50");

  // Zakładając: A ma 700  Gdy: A składa 750  Wtedy: odrzucona; 700 przyjęta
  doZrobienia("Oferta w ciemno nie może przekraczać gotówki gracza");

  // Zakładając: B już złożył 300, A składa 300
  // Wtedy: oferta A przyjęta (w ciemno nie ma podbicia; równe kwoty są dozwolone i dają remis)
  doZrobienia("W ofertach w ciemno nie obowiązuje minimalne podbicie względem innych graczy");

  // Zakładając: A złożył 400 o t = 5 s
  // Gdy: A wysyła drugą ofertę 500 o t = 10 s
  // Wtedy: odrzucona; ważna jest 400 (propozycja: zatwierdzonej oferty nie zmienia się ani nie wycofuje)
  doZrobienia("Każdy gracz składa jedną ofertę i nie może jej zmienić ani wycofać");

  // Zakładając: para odkryta o t = 0; A, B, C złożyli oferty, D nie
  // Gdy: mija 30 s
  // Wtedy: zbieranie się kończy i następuje ujawnienie; D nie bierze udziału w tej parze
  doZrobienia("Po 30 s zbieranie ofert kończy się bez względu na to, kto złożył");

  // Zakładając: para odkryta o t = 0; A, B, C, D złożyli oferty do t = 12 s
  // Gdy: przyjęta zostaje ostatnia oferta
  // Wtedy: ujawnienie od razu, bez czekania do 30 s (propozycja)
  doZrobienia("Gdy wszyscy uprawnieni złożyli oferty, ujawnienie następuje od razu");

  // Zakładając: B ma 0 gotówki, C jest zablokowany; A i D złożyli oferty o t = 8 s
  // Wtedy: ujawnienie od razu – B i C nie są uprawnieni, więc na nich się nie czeka (propozycja)
  doZrobienia("Na gracza bez gotówki ani na zablokowanego nie czeka się z ujawnieniem");

  // Zakładając: zbieranie ofert do pary nr 2 się skończyło (ujawnienie lub ekran wyniku)
  // Gdy: A wysyła ofertę 300  Wtedy: odrzucona
  doZrobienia("Oferty złożonej po końcu zbierania nie przyjmuje się");
});

cecha("Runda 2: ujawnienie i wynik", () => {
  // Zakładając: para Egipt 2 + Orient 4; oferty A 300, B 450, C 200, D 100
  // Gdy: zbieranie się kończy
  // Wtedy: wszyscy widzą naraz wszystkie cztery oferty z kwotami
  doZrobienia("Wszystkie oferty są ujawniane naraz po końcu zbierania");

  // Zakładając: jak wyżej, B ma 1500
  // Gdy: następuje ujawnienie
  // Wtedy: B dostaje obie karty, płaci 450 do banku i ma 1050; A, C, D płacą 0
  doZrobienia("Najwyższa oferta wygrywa obie karty pary i płaci swoją ofertę raz");

  // Zakładając: tylko C złożył ofertę 50
  // Wtedy: C wygrywa parę za 50
  doZrobienia("Jedyna oferta wygrywa parę");

  // Zakładając: para Polinezja 1 + Unikaty 3; nikt nie złożył oferty w 30 s
  // Wtedy: obie karty wychodzą z gry, gotówka bez zmian
  doZrobienia("Para bez ofert wychodzi z gry w całości");

  // Zakładając: B wygrał parę nr 1
  // Gdy: trwa ekran wyniku (zwycięzca, kwota, wszystkie oferty, efekty)
  // Wtedy: po 3 s odkrywa się para nr 2 i startuje nowe 30 s
  doZrobienia("Po ekranie wyniku pary odkrywa się następna para");
});

cecha("Runda 2: efekty pary", () => {
  // Zakładając: A nie ma Inków, ma 1500
  // Gdy: A wygrywa parę Inkowie 1 + Inkowie 3 za 600
  // Wtedy: 1500 − 600 + 50 (pierwsza karta Inków) + 100 (druga) = 1050
  doZrobienia("Dwie karty Inków w parze dają dwie kolejne premie Inków");

  // Zakładając: A ma 1 kartę Orientu; B 1000, C 120, D 0
  // Gdy: A wygrywa parę Orient 2 + Orient 5
  // Wtedy: najpierw strata 100 (druga karta), potem 150 (trzecia): B 750, C 0, D 0
  doZrobienia("Dwie karty Orientu w parze dają dwie kolejne straty, każda do zera");

  // Zakładając: A ma 1 kartę Inków, 2 karty Orientu, 1000 gotówki; B ma 500
  // Gdy: A wygrywa parę Inkowie 4 + Orient 1 za 400
  // Wtedy: A 1000 − 400 + 100 = 700; B, C, D tracą po 150 (B ma 350)
  doZrobienia("Para Inkowie + Orient rozlicza oba efekty");

  // Zakładając: A ma 500, nie ma Inków
  // Gdy: A wygrywa parę Egipt 3 + Inkowie 2 za 500
  // Wtedy: najpierw płatność (0), potem premia 50 → A ma 50
  doZrobienia("Najpierw płatność za parę, potem efekty jej kart w kolejności kart w parze");

  // Zakładając: C ma użytego Blokera
  // Gdy: C wygrywa parę Słowianie 2 + Słowianie 5
  // Wtedy: Bloker C gotowy; jedno odświeżenie (druga karta nic nie dodaje, Bloker nie „zapamiętuje” zapasu)
  doZrobienia("Dwie karty Słowian w parze odświeżają Blokera tylko raz");

  // Zakładając: D wygrywa parę Egipt 1 + Polinezja 4
  // Wtedy: brak efektów natychmiastowych; obie karty w kolekcji D (premie końcowe poza zakresem)
  doZrobienia("Karty bez efektu natychmiastowego trafiają tylko do kolekcji");
});

cecha("Runda 2: dogrywka", () => {
  // Zakładając: para Kipu (Inkowie 2) + Złota lama (Inkowie 4); oferty A 300, B 450, C 200, D 450
  // Gdy: następuje ujawnienie
  // Wtedy: dogrywka tylko B i D, najwyższa kwota 450 bez właściciela, timer 10 s; A i C czekają
  doZrobienia("Remis najwyższych ofert uruchamia dogrywkę tylko dla remisujących");

  // Zakładając: dogrywka B i D od 450
  // Gdy: A składa ofertę 500  Wtedy: odrzucona
  doZrobienia("W dogrywce nie licytują gracze spoza remisu");

  // Zakładając: dogrywka B i D od 450
  // Gdy: B składa 450, potem 480  Wtedy: obie odrzucone; 500 przyjęte (podbicie o co najmniej 50 nad kwotę remisową)
  doZrobienia("Pierwsza oferta w dogrywce musi przebić kwotę remisową o co najmniej 50");

  // Zakładając: dogrywka B i D od 450; B 500 o t = 4 s, D 600 o t = 9 s
  // Gdy: mija 10 s od oferty D
  // Wtedy: D wygrywa parę i płaci 600 (nie swoją ofertę w ciemno 450); potem efekty pary
  doZrobienia("Dogrywka toczy się jak licytacja jawna, a zwycięzca płaci ostatnią ofertę");

  // Zakładając: B 450 i D 450, D ma dokładnie 450 gotówki
  // Wtedy: D nie może podbić; jeśli B podbije do 500, B wygrywa
  doZrobienia("Remisujący bez gotówki na podbicie może tylko czekać");

  // Zakładając: dogrywka B i D od 450
  // Gdy: przez 10 s nikt nie podbija
  // Wtedy: (propozycja) wygrywa losowo jeden z remisujących (ziarno partii) i płaci 450
  doZrobienia("Dogrywka bez podbicia rozstrzyga się losowaniem między remisującymi za kwotę remisową");

  // Zakładając: oferty A 500, B 500, C 500, D 300
  // Wtedy: dogrywka A, B, C od 500; D czeka
  doZrobienia("Remis trzech graczy daje dogrywkę we trzech");

  // Zakładając: oferty A 300, B 300, C 200, D 600
  // Wtedy: D wygrywa za 600, dogrywki nie ma
  doZrobienia("Remis niższych ofert nie ma znaczenia");

  // Zakładając: dogrywka B i D wygrana przez D
  // Wtedy: ekran wyniku 3 s, potem następna para
  doZrobienia("Po dogrywce jest zwykły ekran wyniku i następna para");
});

cecha("Runda 2: Bloker", () => {
  // Zakładając: zbieranie ofert trwa, A ma gotowego Blokera
  // Gdy: A blokuje C  Wtedy: C wykluczony z tej pary, Bloker A użyty, wszyscy widzą kto kogo; timer 30 s się nie zmienia (propozycja)
  doZrobienia("Blokada w rundzie 2 działa podczas zbierania ofert i nie zmienia timera");

  // Zakładając: C złożył 600, potem A blokuje C; B złożył 400
  // Gdy: następuje ujawnienie
  // Wtedy: oferta C się nie liczy i nie jest ujawniana (propozycja); B wygrywa za 400
  doZrobienia("Oferta zablokowanego gracza się nie liczy");

  // Zakładając: A zablokował C  Gdy: C składa 300  Wtedy: odrzucona
  doZrobienia("Zablokowany gracz nie składa oferty w tej parze");

  // Zakładając: A złożył już swoją ofertę 300
  // Gdy: A blokuje D  Wtedy: przyjęte (złożenie oferty nie odbiera prawa do blokady)
  doZrobienia("Blokować można także po złożeniu własnej oferty");

  // Zakładając: nastąpiło ujawnienie z remisem B i D, A ma gotowego Blokera
  // Gdy: A (lub B) blokuje D podczas dogrywki  Wtedy: odrzucone
  doZrobienia("Po ujawnieniu ofert, także w dogrywce, blokada jest niedozwolona");

  // Zakładając: B złożył 300 i był jedynym oferującym; A blokuje B
  // Gdy: mija 30 s  Wtedy: brak ważnych ofert, para wychodzi z gry
  doZrobienia("Blokada jedynego oferującego sprawia, że para wychodzi z gry");

  // Zakładając: A zablokował D w parze nr 1  Gdy: odkryta para nr 2  Wtedy: D składa ofertę normalnie
  doZrobienia("Blokada w rundzie 2 obowiązuje tylko do końca bieżącej pary");
});

cecha("Runda 2: gracz offline i boty", () => {
  // Zakładając: D offline, A 300, B 200, C nic
  // Gdy: mija 30 s  Wtedy: A wygrywa; nikt nie składa oferty za D
  doZrobienia("Gracz offline nie składa oferty, a gra nie czeka na niego dłużej niż 30 s");

  // Zakładając: D złożył 500 i się rozłączył
  // Wtedy: oferta D jest ważna; jeśli najwyższa, D wygrywa i płaci
  doZrobienia("Oferta złożona przed rozłączeniem zostaje ważna");

  // Zakładając: D wraca o t = 20 s zbierania  Wtedy: widzi bieżącą parę i pozostałe 10 s, może złożyć ofertę
  doZrobienia("Gracz, który wraca w trakcie zbierania, może jeszcze złożyć ofertę");

  // Zakładając: B jest botem z 1000 gotówki
  // Gdy: odkryta zostaje para
  // Wtedy: (propozycja) bot po 1–4 s składa jedną ofertę losową 100–300 co 50, nie wyższą niż jego gotówka
  //        (gdy ma 50–99 – oferuje 50; przy 0 nie składa); nie blokuje
  doZrobienia("Bot w rundzie 2 składa jedną losową ofertę w ciemno jak w rundzie 1");

  // Zakładając: dogrywka bota B z graczem D od 300
  // Wtedy: (propozycja) bot w dogrywce nie podbija
  doZrobienia("Bot nie licytuje w dogrywce");
});

cecha("Koniec rundy 2", () => {
  // Zakładając: trwa ekran wyniku czwartej pary  Gdy: mija 3 s
  // Wtedy: runda 2 się kończy (zdarzenie koniec-rundy), zaczyna się runda 3
  doZrobienia("Po czwartej parze runda 2 się kończy i zaczyna się runda 3");

  // Zakładając: po rundzie 2 A 150, B 0, C 1900, D 700  Gdy: zaczyna się runda 3  Wtedy: A 650, B 500, C 2400, D 1200
  doZrobienia("Przed rundą 3 każdy gracz dostaje dopłatę 500");

  // Zakładając: A użył Blokera w rundzie 2 i nie wygrał Słowian  Gdy: zaczyna się runda 3  Wtedy: nadal użyty
  doZrobienia("Przejście do rundy 3 nie odświeża Blokera");

  // Zakładając: w rundzie 2 jedna para wyszła z gry  Wtedy: runda 3 ma swoje 4 pary bez zmian
  doZrobienia("Pary, które wyszły z gry w rundzie 2, nie są zastępowane");
});

cecha("Widok gracza w rundzie 2", () => {
  // Zakładając: A złożył 400, B złożył 250, C i D nie
  // Wtedy: widok C pokazuje, że A i B złożyli (bez kwot); kwoty A ani B nie ma nigdzie w widoku C
  doZrobienia("Przed ujawnieniem widać, kto złożył ofertę, ale nie jej kwotę");

  // Zakładając: A złożył 400  Wtedy: widok A pokazuje jego własną kwotę 400
  doZrobienia("Gracz widzi swoją własną ofertę w ciemno");

  // Zakładając: zbieranie ofert do pary nr 2  Wtedy: widok zawiera karty par 1–2, nie zawiera par 3–4 ani rundy 3
  doZrobienia("Gracz nie widzi par, które nie zostały jeszcze odkryte");

  // Zakładając: trwa zbieranie, A ma Bloker gotowy, C złożył ofertę
  // Wtedy: A widzi parę, pozostały czas, gotówkę i Blokery wszystkich, listę złożonych ofert i może blokować
  doZrobienia("Widok zbierania ofert pokazuje parę, timer, kto złożył i stan graczy");

  // Zakładając: ujawnienie: A 300, B 450, C 200, D brak
  // Wtedy: wszyscy widzą wszystkie kwoty i że D nie złożył; wartości kart pary nadal ukryte (poza kartami wiedzy)
  doZrobienia("Po ujawnieniu widać wszystkie oferty, ale nie wartości kart");
});
