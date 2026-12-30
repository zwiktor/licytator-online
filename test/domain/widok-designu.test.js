// Dane, których potrzebuje klient designu v1 (docs/design/ekrany.md → „Do dodania w serwerze”).
// Klient nie importuje src/domain/dane, więc wszystko, co ekran pokazuje, musi przyjść w widoku.
// Wszystko jako doZrobienia: czeka na bramkę 1.

import { cecha, doZrobienia } from "../support/scenariusz.js";

cecha("Widok: wiedza i karty z nazwami", () => {
  doZrobienia("Zakładając przygotowanie, wtedy mojaWiedza[].pozycje mają {nr, lot, nazwa, wartosc}, a lot karty na stole da się porównać z licytacja.karty[].lot");
  doZrobienia("Zakładając dowolny moment, wtedy widok nie zawiera wartości kart, których gracz nie zna (test ukrytej informacji)");
});

cecha("Widok: dane do paneli efektów i timera", () => {
  doZrobienia("Zakładając partię, wtedy widok podaje scenariusz.efekty: dla każdej kategorii tabelę kwot (np. Egipt: 1–5 kart → 0/200/400/800/1600) i stawki Polinezji, Unikatów, Inków, Orientu");
  doZrobienia("Zakładając licytację, wtedy licytacja.czasMs podaje pełną długość odliczania (10 000 jawna, 30 000 w ciemno), a pozostaloMs – ile zostało");
  doZrobienia("Zakładając cudzą ofertę, wtedy licytacja.buforMs podaje pozostały czas bufora (0–1000)");
  doZrobienia("Zakładając runda 2, wtedy licytacja.czekamyNa podaje miejsca graczy, którzy mogą jeszcze złożyć ofertę (bez zablokowanych i tych, którzy złożyli)");
  doZrobienia("Zakładając koniec licytacji, wtedy wpis historia[] zawiera efekty z gry (premia Inków, straty Orientu, odnowienie Blokera)");
});

cecha("Odpowiedź błędu z kodem", () => {
  doZrobienia("Zakładając dowolny błąd akcji, wtedy odpowiedź ma kod i dotychczasowe pole komunikat (np. uprzedzil, juzZablokowany, zablokowany, prowadzisz, brakGotowki, blokerUzyty, dogrywkaBezBlokad, brakStolu, stolPelny, trwaPartia, pseudonimZajety, pseudonimPusty, pseudonimZaDlugi)");
  doZrobienia("Zakładając pseudonim pusty albo dłuższy niż 20 znaków, wtedy kod pseudonimPusty / pseudonimZaDlugi i tekst „Wpisz pseudonim (1–20 znaków).”");
});

cecha("Ankieta: status innych graczy", () => {
  doZrobienia("Zakładając koniec partii, wtedy widok gospodarza podaje, którzy ludzie jeszcze wypełniają ankietę (tylko status, bez odpowiedzi)");
});
