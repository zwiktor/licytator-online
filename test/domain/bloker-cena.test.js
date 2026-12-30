// Scenariusze: Bloker po testach (decyzje Wiktora 2026-12-16).
// - Blokada odnawia timer licytacji jawnej do 10 s i NIE cofa licytacji: cena zostaje.
//   Kolejna oferta musi przebić najwyższą złożoną kwotę (także zablokowanego).
//   Oferta zablokowanego prowadzącego zostaje w mocy: zasady-zmiany.test.js (decyzja 29.12.2026).
// - W rundzie 2 (oferty w ciemno) blokada nie zmienia timera.
// - Jednego gracza nie można zablokować drugi raz w tej samej licytacji; komunikat mówi,
//   że zrobił to już inny gracz.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { zakladajac, G } from "../support/partia.js";

cecha("Bloker: cena po blokadzie się nie cofa", () => {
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
