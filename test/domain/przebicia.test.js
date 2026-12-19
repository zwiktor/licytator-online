// Przebicia +10 / +20 / +50 zł (decyzja Wiktora z 19.12.2026, z prac nad interfejsem).
// Zastępuje jeden przycisk „Przebij” (+50 zł). Scenariusze czekają na kod: doZrobienia.
// Wątpliwości do rozstrzygnięcia przed implementacją: docs/zasady-online.md, sekcja „Przebicia +10 / +20 / +50 zł”.

import { cecha, doZrobienia } from "../support/scenariusz.js";

cecha("Licytacja jawna: trzy przebicia", () => {
  doZrobienia("Zakładając licytację z ceną 200 zł, Gdy gracz wybiera +10, Wtedy jego oferta to 210 zł i timer odnawia się do 10 s");
  doZrobienia("Zakładając licytację z ceną 200 zł, Gdy gracz wybiera +20, Wtedy jego oferta to 220 zł");
  doZrobienia("Zakładając licytację z ceną 200 zł, Gdy gracz wybiera +50, Wtedy jego oferta to 250 zł");
  doZrobienia("Zakładając gracza z 215 zł i cenę 200 zł, Gdy wybiera +20, Wtedy oferta jest odrzucona, bo przekracza gotówkę, a +10 jest dostępne");
  doZrobienia("Zakładając, że gracz prowadzi licytację, Gdy wybiera dowolne przebicie, Wtedy oferta jest odrzucona (nie przebija się własnej oferty)");
  doZrobienia("Zakładając dwie oferty wysłane jednocześnie, +10 i +50, Gdy serwer przyjmie pierwszą, Wtedy druga jest odrzucona komunikatem „Ktoś Cię uprzedził”");
  doZrobienia("Zakładając zablokowanego gracza, Gdy wybiera dowolne przebicie, Wtedy oferta jest odrzucona");
});

cecha("Widok gracza: przyciski przebicia", () => {
  doZrobienia("Zakładając licytację jawną, Wtedy gracz widzi trzy przyciski: +10 zł, +20 zł i +50 zł");
  doZrobienia("Zakładając, że gracza nie stać na przebicie, Wtedy ten przycisk jest nieaktywny z powodem „za mało środków”");
});
