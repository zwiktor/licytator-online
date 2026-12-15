import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { KARTY, KATEGORIE } from "../../src/domain/dane/karty.js";
import { SCENARIUSZE } from "../../src/domain/dane/scenariusze.js";

// Pilnuje, żeby dane przepisane z dokumentu „Scenariusze 1–3” się zgadzały.
const OCZEKIWANE = {
  1: { suma: 800, zestaw: [50, 100, 100, 150, 400] },
  2: { suma: 1200, zestaw: [50, 100, 150, 200, 700] },
  3: { suma: 1600, zestaw: [100, 200, 250, 350, 700] },
};

cecha("Dane kart i scenariuszy", () => {
  scenariusz("Jest 30 kart: 6 kategorii po 5, LOT 01–30", () => {
    oczekuj.equal(KARTY.length, 30);
    oczekuj.deepEqual(KARTY.map((x) => x.lot), Array.from({ length: 30 }, (_, i) => i + 1));
    for (const kat of KATEGORIE) oczekuj.equal(KARTY.filter((x) => x.kategoria === kat).length, 5);
  });

  for (const [nr, { suma, zestaw }] of Object.entries(OCZEKIWANE)) {
    scenariusz(`Scenariusz ${nr}: każda kategoria ma zestaw ${zestaw.join(", ")} (suma ${suma})`, () => {
      for (const kat of KATEGORIE) {
        const w = SCENARIUSZE[nr].wartosci[kat];
        oczekuj.deepEqual([...w].sort((a, b) => a - b), zestaw, `${kat}`);
      }
    });

    scenariusz(`Scenariusz ${nr}: karty wiedzy pokrywają wszystkie 6 kategorii`, () => {
      const wiedza = SCENARIUSZE[nr].wiedza;
      const specjalnosci = wiedza.map((w) => w.specjalnosc);
      oczekuj.equal(new Set(specjalnosci).size, 4, "4 różne specjalności");
      oczekuj.equal(wiedza[0].wspolna, wiedza[1].wspolna, "gracze 1+2 dzielą wspólną");
      oczekuj.equal(wiedza[2].wspolna, wiedza[3].wspolna, "gracze 3+4 dzielą wspólną");
      const wszystkie = new Set([...specjalnosci, wiedza[0].wspolna, wiedza[2].wspolna]);
      oczekuj.deepEqual([...wszystkie].sort(), [...KATEGORIE].sort());
    });
  }
});
