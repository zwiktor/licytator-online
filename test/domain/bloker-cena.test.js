// Scenariusze: Bloker po testach (decyzje Wiktora 2026-12-16).
// - Blokada odnawia timer licytacji jawnej do 10 s i NIE cofa licytacji: cena zostaje.
//   Kolejna oferta musi przebić najwyższą złożoną kwotę (także zablokowanego).
//   Gdy nikt nie przebije, kartę dostaje najlepsza oferta niezablokowanego gracza.
// - W rundzie 2 (oferty w ciemno) blokada nie zmienia timera.
// - Jednego gracza nie można zablokować drugi raz w tej samej licytacji; komunikat mówi,
//   że zrobił to już inny gracz.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { zakladajac, G } from "../support/partia.js";

cecha("Bloker: cena po blokadzie się nie cofa", () => {
  scenariusz("Po zablokowaniu prowadzącego cena zostaje, a prowadzi najlepsza oferta pozostałych", () => {
    const s = zakladajac({ karta: "egipt 1" }).oferta("A", 200).oferta("B", 250).mija(4_000).blokuje("A", "B");
    const l = s.widok("C").licytacja;
    oczekuj.equal(l.cena, 250);
    oczekuj.deepEqual(l.najwyzsza, { gracz: G.A, kwota: 200 });
    oczekuj.equal(l.pozostaloMs, 10_000, "blokada odnawia timer");
  });

  scenariusz("Kolejna oferta po blokadzie musi przebić cenę zablokowanego", () => {
    const s = zakladajac().oferta("A", 200).oferta("B", 250).blokuje("A", "B");
    oczekuj.ok(s.oferta("C", 250).blad);
    s.mija(1_000); // bufor po ofercie B
    oczekuj.ok(s.gdy("C", { typ: "przebij", nad: 200 }).blad, "przebicie liczy się od ceny 250");
    s.gdy("C", { typ: "przebij", nad: 250 });
    oczekuj.equal(s.blad, null);
    oczekuj.deepEqual(s.widok("D").licytacja.najwyzsza, { gracz: G.C, kwota: 300 });
  });

  scenariusz("Gracz, którego ofertę przykryła zablokowana, może ją przebić", () => {
    const s = zakladajac().oferta("A", 200).oferta("B", 250).blokuje("C", "B").mija(1_000).gdy("A", { typ: "przebij", nad: 250 });
    oczekuj.equal(s.blad, null);
    oczekuj.deepEqual(s.widok("D").licytacja.najwyzsza, { gracz: G.A, kwota: 300 });
  });

  scenariusz("Gdy nikt nie przebije, kartę dostaje najlepsza oferta pozostałych za swoją kwotę", () => {
    const s = zakladajac({ karta: "egipt 1" }).oferta("A", 200).oferta("B", 250).blokuje("C", "B").mija(10_000);
    oczekuj.equal(s.gracz("A").kolekcja.length, 1);
    oczekuj.equal(s.gracz("A").gotowka, 800);
    oczekuj.equal(s.gracz("B").gotowka, 1000);
  });

  scenariusz("Blokada jedynego licytującego: cena zostaje, a bez przebicia karta wychodzi z gry", () => {
    const s = zakladajac().oferta("B", 100).blokuje("A", "B");
    const l = s.widok("C").licytacja;
    oczekuj.equal(l.najwyzsza, null);
    oczekuj.equal(l.cena, 100);
    oczekuj.ok(s.oferta("C", 100).blad);
    s.mija(10_000);
    oczekuj.equal(s.stan.wyszly.length, 1);
  });

  scenariusz("W rundzie 2 blokada nie zmienia timera", () => {
    const s = zakladajac().doRundy2().mija(20_000).blokuje("A", "C");
    oczekuj.equal(s.widok("B").licytacja.pozostaloMs, 10_000);
  });
});

cecha("Bloker: drugi raz tego samego gracza", () => {
  scenariusz("Drugiej blokady tego samego gracza nie można złożyć, a komunikat to wyjaśnia", () => {
    const s = zakladajac().blokuje("A", "D").blokuje("B", "D");
    oczekuj.equal(s.blad, "Ten gracz jest już zablokowany przez innego gracza");
    oczekuj.equal(s.gracz("B").bloker, "gotowy", "Bloker B nie przepada");
  });

  scenariusz("Widok mówi, kto kogo zablokował, więc ekran może wyłączyć ten wybór", () => {
    const s = zakladajac().blokuje("A", "D");
    oczekuj.deepEqual(s.widok("B").licytacja.blokady, [{ kto: G.A, kogo: G.D }]);
  });
});
