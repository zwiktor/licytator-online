import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { nowyStanStolu, akcjaStolu, widokStolu, terminStolu } from "../../src/domain/stol.js";

function stolZGraczami() {
  let stan = nowyStanStolu();
  const env = { teraz: 0, ziarno: 5 };
  ["a", "b", "c", "d"].forEach((t, i) => {
    stan = akcjaStolu(stan, t, { typ: "usiadz", miejsce: i, pseudonim: t.toUpperCase() }, env).stan;
  });
  return stan;
}

cecha("Stół: lobby i partia razem", () => {
  scenariusz("Licytować można dopiero po starcie partii", () => {
    const stan = stolZGraczami();
    const wynik = akcjaStolu(stan, "a", { typ: "oferta", kwota: 50 }, { teraz: 0 });
    oczekuj.equal(wynik.blad, "Partia jeszcze się nie zaczęła");
  });

  scenariusz("Start rozdaje partię w scenariuszu wybranym w lobby", () => {
    let stan = stolZGraczami();
    stan = akcjaStolu(stan, "a", { typ: "scenariusz", scenariusz: "3" }, { teraz: 0 }).stan;
    const wynik = akcjaStolu(stan, "a", { typ: "start" }, { teraz: 1_000, ziarno: 7 });
    oczekuj.equal(wynik.blad, null);
    oczekuj.equal(wynik.stan.partia.scenariusz, "3");
    oczekuj.equal(terminStolu(wynik.stan), 11_000);
  });

  scenariusz("Oferta trafia do gracza z miejsca, przy którym siedzi token", () => {
    let stan = akcjaStolu(stolZGraczami(), "a", { typ: "start" }, { teraz: 0, ziarno: 1 }).stan;
    const wynik = akcjaStolu(stan, "c", { typ: "oferta", kwota: 100 }, { teraz: 500 });
    oczekuj.deepEqual(wynik.stan.partia.licytacja.oferty, [{ gracz: 2, kwota: 100 }]);
  });

  scenariusz("Osoba spoza stołu nie licytuje", () => {
    const stan = akcjaStolu(stolZGraczami(), "a", { typ: "start" }, { teraz: 0, ziarno: 1 }).stan;
    const wynik = akcjaStolu(stan, "obcy", { typ: "oferta", kwota: 100 }, { teraz: 500 });
    oczekuj.equal(wynik.blad, "Nie siedzisz przy stole");
  });

  scenariusz("Spóźniona oferta nie ratuje licytacji, której czas już minął", () => {
    let stan = akcjaStolu(stolZGraczami(), "a", { typ: "start" }, { teraz: 0, ziarno: 1 }).stan;
    stan = akcjaStolu(stan, "b", { typ: "oferta", kwota: 100 }, { teraz: 1_000 }).stan;
    // Alarm serwera się spóźnił: oferta C dociera po końcu licytacji (11 000).
    const wynik = akcjaStolu(stan, "c", { typ: "oferta", kwota: 150 }, { teraz: 11_500 });
    oczekuj.ok(wynik.blad);
    oczekuj.equal(wynik.stan.partia.gracze[1].gotowka, 900, "karta przypadła B przed ofertą C");
  });

  scenariusz("Widok stołu zawiera partię z perspektywy gracza", () => {
    const stan = akcjaStolu(stolZGraczami(), "a", { typ: "start" }, { teraz: 0, ziarno: 1 }).stan;
    const widok = widokStolu(stan, "b", new Set(["b"]), 2_000);
    oczekuj.equal(widok.ty, 1);
    oczekuj.equal(widok.partia.ty, 1);
    oczekuj.equal(widok.partia.licytacja.pozostaloMs, 8_000);
    oczekuj.ok(!JSON.stringify(widok).includes('"token"'));
  });
});
