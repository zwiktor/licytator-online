// Scenariusze dla nowych ekranów z mockupu UX/UI (iteracja 5, 29.12.2026).
// Tylko to, co dotyka domeny i serwera. Ekran, ustawienia w przeglądarce, animacje
// i dźwięki są po stronie klienta i nie mają tu scenariuszy (lista w opisie PR).
// Wszystko jako doZrobienia: czeka na zatwierdzenie przez Wiktora (bramka 1).

import { cecha, doZrobienia } from "../support/scenariusz.js";

cecha("Dołączanie do stołu: komunikaty błędów", () => {
  doZrobienia(
    "Zakładając cztery zajęte miejsca, gdy piąta osoba próbuje usiąść, wtedy dostaje błąd „Stół jest pełny” i nikt nie traci miejsca"
  );
  doZrobienia(
    "Zakładając pełny stół z botem, gdy gospodarz usunie bota, wtedy nowa osoba może usiąść na zwolnionym miejscu"
  );
  doZrobienia(
    "Zakładając trwającą partię, gdy nowa osoba próbuje usiąść, wtedy dostaje błąd „Na tym stole trwa partia” (dziś: „Gra już trwa”)"
  );
  doZrobienia(
    "Zakładając, że Ania siedzi przy stole, gdy ktoś inny podaje pseudonim „ania”, wtedy dostaje błąd o zajętym pseudonimie z tym pseudonimem w treści"
  );
  doZrobienia(
    "Zakładając kod, dla którego nikt nie utworzył stołu, gdy ktoś łączy się z /ws/KOD, wtedy serwer odpowiada błędem „Nie ma stołu o kodzie KOD” i nie tworzy pustego stołu"
  );
  doZrobienia(
    "Zakładając stół utworzony przez /api/new, gdy ktoś łączy się z jego kodem, wtedy trafia do lobby tego stołu"
  );
});

cecha("Koniec partii: karty i ceny", () => {
  doZrobienia(
    "Zakładając koniec partii, wtedy widok każdego gracza ma historię wszystkich licytacji: runda, karty (para razem), zwycięzca i zapłacona kwota"
  );
  doZrobienia(
    "Zakładając koniec partii, wtedy dla każdej kupionej karty widok podaje jej wartość ze scenariusza, a różnica „wartość minus cena” liczy się dla całej pary"
  );
  doZrobienia(
    "Zakładając kartę bez ofert, wtedy w historii ma zwycięzcę null i cenę null, a w podsumowaniu gracza się nie pojawia"
  );
  doZrobienia(
    "Zakładając trwającą partię, wtedy widok nie zawiera wartości kart ani tabeli wartości (dopiero po rundzie 3)"
  );
});

cecha("Licytacja: stany potrzebne ekranowi", () => {
  doZrobienia(
    "Zakładając gotówkę 860 zł i cenę 840 zł, gdy gracz przebija o 50 zł, wtedy dostaje błąd o za małej gotówce, a widok pozwala ekranowi wyłączyć ten przycisk (widać własną gotówkę i cenę)"
  );
  doZrobienia(
    "Zakładając rundę 2 i blokadę Ani, wtedy widok Ani mówi, że jest zablokowana w tej parze i kto ją zablokował"
  );
  doZrobienia(
    "Zakładając dogrywkę, wtedy widok mówi, że Bloker jest w niej niedostępny"
  );
  doZrobienia(
    "Zakładając dogrywkę bez przebicia, wtedy wynik zawiera listę losowanych (remisujący) i zwycięzcę losowania, żeby ekran mógł je pokazać"
  );
});

cecha("Ankieta: wersja 2 (pytania neutralne płciowo)", () => {
  doZrobienia(
    "Zakładając nową ankietę, wtedy pytania mają brzmienie z docs/design/teksty.json → ankieta.pytania, a każda odpowiedź zapisuje się z wersją ankiety 2"
  );
  doZrobienia(
    "Zakładając odpowiedzi z wersji 1 i 2, wtedy zestawienie wyników nie łączy ich bez oznaczenia wersji"
  );
  doZrobienia(
    "Zakładając, że gospodarz zaczyna następną partię, gdy ankieta gracza nie jest wysłana, wtedy ankieta się zamyka i nic nie jest zapisywane (jak dotąd)"
  );
});
