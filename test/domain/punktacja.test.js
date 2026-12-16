// Scenariusze: punktacja końcowa partii. Decyzje Wiktora 2026-12-16:
// jeden wspólny rzut k6 dla wszystkich (z animacją w kliencie); przy pełnym remisie
// (ten sam wynik i ta sama gotówka) wygrywa każdy z remisujących.
// Zasady (instrukcja, karty): wynik = gotówka + wartości kart (tabela scenariusza) + premie:
// Egipt 0/200/400/800/1600, Polinezja 50–250 × wszystkie karty w kolekcji,
// Unikaty 100–500 × rzut k6. Remis wyniku: więcej gotówki wygrywa.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { zakladajac, k, G } from "../support/partia.js";
import { wynikPartii } from "../../src/domain/punktacja.js";

// Partia na końcu, z podanymi kolekcjami i gotówką (scenariusz 2: wartości z dokumentu).
function koniec({ kolekcje = {}, gotowka = {}, scenariusz: sc = "2", ziarno = 1 } = {}) {
  const s = zakladajac({ scenariusz: sc, ziarno }).doRundy3();
  for (let i = 0; i < 4; i++) s.pominLicytacje();
  for (const [litera, lista] of Object.entries(kolekcje)) s.gracz(litera).kolekcja = lista.map(k);
  for (const [litera, v] of Object.entries(gotowka)) s.gracz(litera).gotowka = v;
  return s;
}

cecha("Punktacja końcowa", () => {
  // Scenariusz 2: Egipt 1 = 700, Inkowie 4 = 700, Orient 3 = 50.
  scenariusz("Wynik to gotówka plus wartości kart ze scenariusza", () => {
    const s = koniec({ kolekcje: { A: ["egipt 1", "inkowie 4", "orient 3"] }, gotowka: { A: 300 } });
    const a = wynikPartii(s.stan, 4).gracze[G.A];
    oczekuj.equal(a.gotowka, 300);
    oczekuj.equal(a.karty, 700 + 700 + 50);
    oczekuj.equal(a.egipt, 0, "jedna karta Egiptu: premia 0");
    oczekuj.equal(a.suma, 300 + 1450);
  });

  scenariusz("Premia Egiptu: 0, 200, 400, 800, 1600 za 1–5 kart", () => {
    const egipt = ["egipt 1", "egipt 2", "egipt 3", "egipt 4", "egipt 5"];
    [0, 200, 400, 800, 1600].forEach((premia, i) => {
      const s = koniec({ kolekcje: { B: egipt.slice(0, i + 1) } });
      oczekuj.equal(wynikPartii(s.stan, 1).gracze[G.B].egipt, premia, `${i + 1} kart`);
    });
  });

  scenariusz("Polinezja: stawka zależna od liczby kart Polinezji razy wszystkie karty w kolekcji", () => {
    // 2 karty Polinezji (stawka 100) i 3 inne karty: 5 kart × 100 = 500
    const s = koniec({ kolekcje: { C: ["polinezja 1", "polinezja 2", "egipt 3", "inkowie 1", "orient 2"] } });
    oczekuj.equal(wynikPartii(s.stan, 1).gracze[G.C].polinezja, 500);
    const bez = koniec({ kolekcje: { C: ["egipt 3", "inkowie 1"] } });
    oczekuj.equal(wynikPartii(bez.stan, 1).gracze[G.C].polinezja, 0);
  });

  scenariusz("Unikaty: mnożnik zależny od liczby kart Unikatów razy wspólny rzut k6", () => {
    // 3 karty Unikatów (mnożnik 300), rzut 5 → 1500
    const s = koniec({ kolekcje: { D: ["unikaty 1", "unikaty 2", "unikaty 3"] } });
    oczekuj.equal(wynikPartii(s.stan, 5).gracze[G.D].unikaty, 1500);
  });

  scenariusz("Jeden rzut k6 obowiązuje wszystkich graczy z Unikatami", () => {
    const s = koniec({ kolekcje: { A: ["unikaty 1"], B: ["unikaty 2", "unikaty 3"] } });
    const w = wynikPartii(s.stan, 3);
    oczekuj.equal(w.rzut, 3);
    oczekuj.equal(w.gracze[G.A].unikaty, 100 * 3);
    oczekuj.equal(w.gracze[G.B].unikaty, 200 * 3);
  });

  scenariusz("Gracz bez kart ma wynik równy swojej gotówce", () => {
    const s = koniec({ kolekcje: { A: [] }, gotowka: { A: 1700 } });
    const a = wynikPartii(s.stan, 6).gracze[G.A];
    oczekuj.deepEqual([a.karty, a.egipt, a.polinezja, a.unikaty, a.suma], [0, 0, 0, 0, 1700]);
  });

  scenariusz("Wygrywa najwyższy wynik", () => {
    const s = koniec({ kolekcje: { A: [], B: ["egipt 1"], C: [], D: [] }, gotowka: { A: 500, B: 500, C: 900, D: 100 } });
    oczekuj.deepEqual(wynikPartii(s.stan, 1).zwyciezcy, [G.B]); // 500 + 700
  });

  scenariusz("Przy równym wyniku wygrywa ten, kto ma więcej gotówki", () => {
    // A: 1200 gotówki; B: 500 gotówki + Egipt 1 (700) = 1200
    const s = koniec({ kolekcje: { A: [], B: ["egipt 1"], C: [], D: [] }, gotowka: { A: 1200, B: 500, C: 0, D: 0 } });
    oczekuj.deepEqual(wynikPartii(s.stan, 1).zwyciezcy, [G.A]);
  });

  scenariusz("Przy równym wyniku i równej gotówce wygrywa każdy z remisujących", () => {
    const s = koniec({ kolekcje: { A: [], B: [], C: [], D: [] }, gotowka: { A: 900, B: 900, C: 300, D: 900 } });
    oczekuj.deepEqual(wynikPartii(s.stan, 1).zwyciezcy, [G.A, G.B, G.D]);
  });
});

cecha("Koniec partii: rzut i wynik w partii", () => {
  scenariusz("Na końcu partii pada jeden rzut k6 i powstaje wynik końcowy", () => {
    const s = zakladajac().doRundy3();
    for (let i = 0; i < 4; i++) s.pominLicytacje();
    const rzut = s.zdarzenia.find((z) => z.typ === "rzut-k6");
    oczekuj.ok(rzut && rzut.wynik >= 1 && rzut.wynik <= 6);
    const w = s.widok("C").wynikKoncowy;
    oczekuj.equal(w.rzut, rzut.wynik);
    oczekuj.equal(w.gracze.length, 4);
    oczekuj.ok(w.zwyciezcy.length >= 1);
  });

  scenariusz("Rzut k6 i wynik końcowy nie są widoczne przed końcem partii", () => {
    const s = zakladajac().doRundy3();
    for (let i = 0; i < 3; i++) s.pominLicytacje();
    s.mija(9_000);
    oczekuj.equal(s.widok("A").wynikKoncowy, null);
    oczekuj.ok(!JSON.stringify(s.widok("A")).includes("rzut"));
  });

  scenariusz("Rzut k6 zależy od ziarna partii i bywa różny", () => {
    const rzuty = new Set();
    for (let z = 1; z <= 30; z++) {
      const s = zakladajac({ ziarno: z }).doRundy3();
      for (let i = 0; i < 4; i++) s.pominLicytacje();
      rzuty.add(s.stan.wynikKoncowy.rzut);
    }
    oczekuj.ok(rzuty.size >= 4, `rzuty: ${[...rzuty]}`);
  });
});
