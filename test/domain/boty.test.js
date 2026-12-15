// Scenariusze: podstawowy bot do testów (prośba Wiktora z 2026-12-16:
// „bot w formie bardzo podstawowej, który licytuje losowo w przedziale 100–300”).
// Czekają na zatwierdzenie (bramka 1).

import { cecha, doZrobienia } from "../support/scenariusz.js";

cecha("Boty w lobby", () => {
  // Zakładając: A (gospodarz) siedzi na miejscu 1, miejsca 2–4 wolne
  // Gdy: A dosadza bota na miejsce 3
  // Wtedy: na miejscu 3 siedzi „Bot 3”, oznaczony jako bot i zawsze online
  doZrobienia("Gospodarz dosadza bota na wolne miejsce");

  // Zakładając: B siedzi na miejscu 2 (nie jest gospodarzem)
  // Gdy: B próbuje dosadzić bota na miejsce 3
  // Wtedy: odrzucone; boty dodaje i usuwa tylko gospodarz
  doZrobienia("Tylko gospodarz dodaje i usuwa boty");

  // Zakładając: miejsce 1 jest wolne
  // Gdy: ktoś próbuje posadzić bota na miejscu 1
  // Wtedy: odrzucone; gospodarzem jest zawsze człowiek
  doZrobienia("Bot nie może zająć miejsca gospodarza");

  // Zakładając: bot siedzi na miejscu 3, partia się nie zaczęła
  // Gdy: gospodarz usuwa bota
  // Wtedy: miejsce 3 jest wolne i może na nim usiąść człowiek
  doZrobienia("Gospodarz usuwa bota przed startem");

  // Zakładając: A na miejscu 1, boty na miejscach 2–4
  // Gdy: A startuje partię
  // Wtedy: partia się zaczyna; boty liczą się jako gracze
  doZrobienia("Partia startuje z jednym człowiekiem i trzema botami");
});

cecha("Bot w licytacji jawnej", () => {
  // Zakładając: odkryto nową kartę
  // Gdy: bot zaczyna licytację tej karty
  // Wtedy: bot losuje swój limit na tę kartę: 100, 150, 200, 250 albo 300
  doZrobienia("Bot losuje na każdą kartę limit od 100 do 300");

  // Zakładając: brak ofert, limit bota 200
  // Gdy: bot licytuje
  // Wtedy: składa ofertę 100 (oferty bota mieszczą się w przedziale 100–300)
  doZrobienia("Pierwsza oferta bota to 100");

  // Zakładając: najwyższa oferta 150 (A), limit bota 250
  // Gdy: bot licytuje
  // Wtedy: podbija o minimum, do 200
  doZrobienia("Bot podbija o 50, dopóki nie przekroczy swojego limitu");

  // Zakładając: najwyższa oferta 250 (A), limit bota 250
  // Gdy: przychodzi jego kolej na reakcję
  // Wtedy: bot nie licytuje (300 > limit)
  doZrobienia("Bot przestaje licytować powyżej swojego limitu");

  // Zakładając: bot prowadzi z ofertą 200
  // Wtedy: bot nie podbija sam siebie
  doZrobienia("Bot nie podbija własnej oferty");

  // Zakładając: najwyższa oferta zmieniła się o t = 0
  // Gdy: bot ma zareagować
  // Wtedy: składa ofertę po losowym czasie od 1 do 4 s (nie natychmiast), zawsze przed końcem timera
  doZrobienia("Bot reaguje po 1–4 s, jak człowiek");

  // Zakładając: bot ma 80 gotówki albo jest zablokowany
  // Wtedy: bot nie licytuje
  doZrobienia("Bot bez gotówki albo zablokowany nie licytuje");

  // Wtedy: bot nigdy nie używa Blokera i nie pokazuje kart wiedzy
  doZrobienia("Bot nie używa Blokera ani kart wiedzy");

  // Zakładając: A na miejscu 1 nic nie robi, boty na miejscach 2–4
  // Gdy: mija czas całej rundy 1
  // Wtedy: runda 1 dochodzi do końca, boty wygrały część kart
  doZrobienia("Runda 1 z trzema botami dochodzi do końca bez udziału człowieka");

  // Wtedy: widok żadnego gracza nie zawiera limitu bota ani jego planowanej reakcji
  doZrobienia("Gracze nie widzą limitu bota");
});
