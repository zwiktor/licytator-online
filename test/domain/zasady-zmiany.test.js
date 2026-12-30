// Zmiany zasad z 29.12.2026 (decyzje Wiktora po badaniu UX).
// 1. Blokada prowadzącego: zablokowany nie licytuje dalej, ale jego oferta zostaje w mocy.
// 2. Pokazywanie kart wiedzy innym graczom na razie wyłączone.
// 3. Gracz widzi, z kim dzieli wspólną kartę wiedzy.
// 4. Bufor 1 s: przebicie w ciągu 1 s od zmiany ceny jest odrzucane komunikatem „Ktoś Cię uprzedził”
//    (gracz nie zapłaci więcej, niż widział na przycisku).
// Wszystko jako doZrobienia: czeka na bramkę 1. Przy wdrożeniu trzeba zmienić scenariusze,
// które opisują starą zasadę (lista w opisie PR).

import { cecha, doZrobienia } from "../support/scenariusz.js";

cecha("Bloker: oferta zablokowanego prowadzącego zostaje w mocy", () => {
  doZrobienia(
    "Zakładając, że B prowadzi z 250 zł, gdy A blokuje B, wtedy B nadal prowadzi z 250 zł, a timer wraca do 10 s"
  );
  doZrobienia(
    "Zakładając zablokowanego B, gdy B próbuje przebić, wtedy dostaje błąd, bo w tej licytacji już nie licytuje"
  );
  doZrobienia(
    "Zakładając zablokowanego prowadzącego B z 250 zł, gdy nikt nie przebije przez 10 s, wtedy B bierze kartę i płaci 250 zł"
  );
  doZrobienia(
    "Zakładając zablokowanego prowadzącego B z 250 zł, gdy C przebija na 300 zł, wtedy prowadzi C, a B nie może odpowiedzieć"
  );
  doZrobienia(
    "Zakładając blokadę jedynego licytującego B, gdy nikt nie przebije, wtedy B bierze kartę za swoją ofertę (karta nie wychodzi z gry)"
  );
  doZrobienia(
    "Zakładając blokadę gracza, który nie prowadzi, wtedy najwyższa oferta i cena się nie zmieniają"
  );
});

cecha("Wiedza: bez pokazywania kart innym", () => {
  doZrobienia(
    "Zakładając przygotowanie albo licytację, gdy gracz wysyła akcję „pokaz-wiedze”, wtedy dostaje błąd i nikt nie widzi jego karty"
  );
  doZrobienia(
    "Zakładając dowolny moment partii, wtedy widok gracza nie zawiera kart wiedzy innych graczy (pole pokazanaWiedza znika lub jest puste)"
  );
});

cecha("Wiedza: wspólnik wspólnej karty", () => {
  doZrobienia(
    "Zakładając, że A i C mają tę samą wspólną kartę wiedzy, wtedy widok A podaje C jako wspólnika tej karty, a widok C podaje A"
  );
  doZrobienia(
    "Zakładając widok B, wtedy B widzi tylko swojego wspólnika, a nie to, kto dzieli wspólną kartę z kim wśród pozostałych"
  );
});

cecha("Licytacja: bufor 1 s po zmianie ceny", () => {
  doZrobienia(
    "Zakładając, że B przebił 0,6 s temu, gdy A przebija, wtedy A dostaje „Ktoś Cię uprzedził”, a cena się nie zmienia"
  );
  doZrobienia(
    "Zakładając, że B przebił 1,2 s temu, gdy A przebija nad aktualną ceną, wtedy oferta A jest przyjęta"
  );
  doZrobienia(
    "Zakładając bufor po przebiciu, wtedy widok podaje, do kiedy trwa bufor, żeby ekran mógł przygasić przyciski na 1 s"
  );
  doZrobienia(
    "Zakładając blokadę prowadzącego (cena się nie zmienia), wtedy bufor nie startuje; nie startuje też przy nowej karcie ani starcie dogrywki"
  );
});
