// Przebicia +10 / +20 / +50 zł. Decyzje Wiktora z 19.12.2026 (docs/zasady-online.md):
// kwoty co 10 zł, pierwsza oferta = kwota z klikniętego przycisku, dogrywka od kwoty
// remisowej + wybrane przebicie, oferty w ciemno co 10 zł od 10 zł.
// Akcja: { typ: "przebij", nad: cena widziana przez gracza, podbicie: 10 | 20 | 50 }.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { zakladajac, G } from "../support/partia.js";

cecha("Licytacja jawna: trzy przebicia", () => {
  for (const podbicie of [10, 20, 50]) {
    scenariusz(`Przebicie +${podbicie} podnosi cenę 200 do ${200 + podbicie} i odnawia timer`, () => {
      const s = zakladajac().oferta("B", 200).mija(6_000).gdy("A", { typ: "przebij", nad: 200, podbicie });
      oczekuj.equal(s.blad, null);
      oczekuj.deepEqual(s.widok("C").licytacja.najwyzsza, { gracz: G.A, kwota: 200 + podbicie });
      oczekuj.equal(s.widok("C").licytacja.pozostaloMs, 10_000);
    });
  }

  scenariusz("Pierwsza oferta na kartę to kwota z klikniętego przycisku", () => {
    const s = zakladajac().gdy("A", { typ: "przebij", nad: null, podbicie: 10 });
    oczekuj.equal(s.blad, null);
    oczekuj.deepEqual(s.widok("B").licytacja.najwyzsza, { gracz: G.A, kwota: 10 });
  });

  scenariusz("Przebicie spoza 10, 20 i 50 jest odrzucane", () => {
    const s = zakladajac().oferta("B", 200).gdy("A", { typ: "przebij", nad: 200, podbicie: 30 });
    oczekuj.ok(s.blad);
  });

  scenariusz("Bez gotówki na +20 przebicie jest odrzucane, a +10 przechodzi", () => {
    const s = zakladajac({ gotowka: { A: 215 } }).oferta("B", 200).mija(1_000);
    oczekuj.ok(s.gdy("A", { typ: "przebij", nad: 200, podbicie: 20 }).blad);
    oczekuj.equal(s.gdy("A", { typ: "przebij", nad: 200, podbicie: 10 }).blad, null);
  });

  scenariusz("Prowadzący nie przebija własnej oferty", () => {
    const s = zakladajac().oferta("A", 200).gdy("A", { typ: "przebij", nad: 200, podbicie: 10 });
    oczekuj.ok(s.blad);
  });

  scenariusz("Z dwóch równoczesnych przebić (+10 i +50) liczy się pierwsze przyjęte", () => {
    const s = zakladajac().oferta("A", 200).mija(1_000)
      .gdy("B", { typ: "przebij", nad: 200, podbicie: 10 })
      .gdy("C", { typ: "przebij", nad: 200, podbicie: 50 });
    oczekuj.equal(s.blad, "Ktoś Cię uprzedził");
    oczekuj.deepEqual(s.widok("A").licytacja.najwyzsza, { gracz: G.B, kwota: 210 });
  });

  scenariusz("Zablokowany gracz nie przebija", () => {
    const s = zakladajac().oferta("A", 200).blokuje("B", "C").gdy("C", { typ: "przebij", nad: 200, podbicie: 10 });
    oczekuj.ok(s.blad);
  });

  scenariusz("Oferta wpisana ręcznie może być wyższa o 10 i musi być wielokrotnością 10", () => {
    const s = zakladajac().oferta("B", 200);
    oczekuj.ok(s.oferta("A", 205).blad);
    oczekuj.equal(s.oferta("A", 210).blad, null);
  });
});

cecha("Dogrywka: przebicia od kwoty remisowej", () => {
  scenariusz("Pierwsze przebicie w dogrywce to kwota remisowa + wybrane przebicie", () => {
    const s = zakladajac().doRundy2();
    s.oferta("B", 450).oferta("D", 450).mija(30_000).mija(3_000);
    oczekuj.equal(s.stan.licytacja.rodzaj, "dogrywka");
    s.gdy("D", { typ: "przebij", nad: null, podbicie: 20 });
    oczekuj.deepEqual(s.widok("A").licytacja.najwyzsza, { gracz: G.D, kwota: 470 });
  });
});

cecha("Oferty w ciemno co 10 zł", () => {
  scenariusz("Oferta w ciemno może wynosić 10 zł i musi być wielokrotnością 10", () => {
    const s = zakladajac().doRundy2();
    oczekuj.ok(s.oferta("A", 15).blad);
    oczekuj.equal(s.oferta("A", 10).blad, null);
    oczekuj.equal(s.oferta("B", 230).blad, null);
  });
});
