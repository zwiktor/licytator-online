// Dane, których potrzebuje klient designu v1 (docs/design/ekrany.md → „Do dodania w serwerze”).
// Klient nie importuje src/domain/dane, więc wszystko, co ekran pokazuje, musi przyjść w widoku.
// Bramka 1 zaliczona 30.12.2026.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { zakladajac, G, k } from "../support/partia.js";
import { rozdaj, widokPartii } from "../../src/domain/partia.js";
import { karta, lotKarty } from "../../src/domain/dane/karty.js";
import { SCENARIUSZE } from "../../src/domain/dane/scenariusze.js";
import { nowyStol, akcjaLobby } from "../../src/domain/lobby.js";
import { nowyStanStolu, akcjaStolu, widokStolu } from "../../src/domain/stol.js";

const LITERY = ["A", "B", "C", "D"];

cecha("Widok: wiedza i karty z nazwami", () => {
  scenariusz("Zakładając przygotowanie, wtedy mojaWiedza[].pozycje mają {nr, lot, nazwa, wartosc}, a lot karty na stole da się porównać z licytacja.karty[].lot", () => {
    const stan = rozdaj({ scenariusz: "2", ziarno: 1, teraz: 0 });
    const widok = widokPartii(stan, G.A, 0);
    oczekuj.ok(widok.przygotowanie);
    for (const w of widok.mojaWiedza) {
      oczekuj.deepEqual(w.pozycje, [1, 2, 3, 4, 5].map((nr) => {
        const lot = lotKarty(w.kategoria, nr);
        return { nr, lot, nazwa: karta(lot).nazwa, wartosc: SCENARIUSZE[2].wartosci[w.kategoria][nr - 1] };
      }));
    }

    const s = zakladajac();
    const { kategoria } = s.widok("A").mojaWiedza[0];
    s.ustawKarte(`${kategoria} 3`);
    const { mojaWiedza, licytacja } = s.widok("A");
    oczekuj.equal(mojaWiedza[0].pozycje.find((p) => p.lot === licytacja.karty[0].lot).nr, 3);
  });

  scenariusz("Zakładając dowolny moment, wtedy widok nie zawiera wartości kart, których gracz nie zna (test ukrytej informacji)", () => {
    const sprawdz = (s, moment) => {
      for (const litera of LITERY) {
        const widok = s.widok(litera);
        const znane = new Set(s.gracz(litera).wiedza.map((w) => w.kategoria));
        let ile = 0;
        JSON.stringify(widok, (klucz, v) => {
          oczekuj.notEqual(klucz, "wartosci", `${moment}: tabela wartości scenariusza u ${litera}`);
          if (v && typeof v === "object" && "wartosc" in v) {
            ile += 1;
            oczekuj.ok(znane.has(karta(v.lot).kategoria), `${moment}: ${litera} widzi wartość LOT ${v.lot}`);
          }
          return v;
        });
        oczekuj.equal(ile, 10, `${moment}: tylko 10 wartości z dwóch kart wiedzy`);
        oczekuj.equal(widok.tabelaWartosci, null, moment);
      }
    };
    const s = zakladajac();
    sprawdz(s, "licytacja w rundzie 1");
    sprawdz(s.oferta("A", 100).mija(10_000), "wynik w rundzie 1");
    s.mija(3_000);
    s.doRundy2();
    sprawdz(s.oferta("A", 100), "oferty w ciemno");
    sprawdz(s.oferta("B", 100).ujawnij(), "remis");
    sprawdz(s.mija(3_000), "dogrywka");
    s.doRundy3();
    sprawdz(s, "runda 3");
    // Zakryta karta: jej lot może być tylko w stałej liście mojej wiedzy, nigdzie indziej.
    const zakryta = s.stan.licytacja.karty[1];
    for (const litera of LITERY) {
      const tekst = JSON.stringify({ ...s.widok(litera), mojaWiedza: [] });
      oczekuj.ok(!new RegExp(`"lot":${zakryta}\\b`).test(tekst), `${litera} widzi zakrytą kartę`);
      oczekuj.ok(!tekst.includes(karta(zakryta).nazwa), `${litera} widzi nazwę zakrytej karty`);
    }
  });
});

cecha("Widok: dane do paneli efektów i timera", () => {
  scenariusz("Zakładając partię, wtedy widok podaje scenariusz.efekty: dla każdej kategorii tabelę kwot (np. Egipt: 1–5 kart → 0/200/400/800/1600) i stawki Polinezji, Unikatów, Inków, Orientu", () => {
    const { gotowkaStartowa, doplata, czasWCiemnoMs } = zakladajac().widok("A").scenariusz;
    oczekuj.deepEqual([gotowkaStartowa, doplata, czasWCiemnoMs], [1000, 500, 30_000], "kwoty z zasad do opisów na ekranie");
    oczekuj.deepEqual(zakladajac().widok("A").scenariusz.efekty, {
      egipt: [0, 200, 400, 800, 1600],
      inkowie: [50, 100, 200, 400, 800],
      slowianie: [], // odnowienie Blokera, bez kwot
      polinezja: [50, 100, 150, 200, 250],
      orient: [50, 100, 150, 200, 250],
      unikaty: [100, 200, 300, 400, 500],
    });
  });

  scenariusz("Zakładając licytację, wtedy licytacja.czasMs podaje pełną długość odliczania (10 000 jawna, 30 000 w ciemno), a pozostaloMs – ile zostało", () => {
    const czasy = (s) => {
      const { czasMs, pozostaloMs } = s.widok("A").licytacja;
      return [czasMs, pozostaloMs];
    };
    const s = zakladajac().mija(4_000);
    oczekuj.deepEqual(czasy(s), [10_000, 6_000]);
    s.doRundy2().mija(12_000);
    oczekuj.deepEqual(czasy(s), [30_000, 18_000]);
    s.oferta("A", 100).oferta("B", 100).ujawnij().mija(3_000 + 1_000);
    oczekuj.equal(s.stan.licytacja.rodzaj, "dogrywka");
    oczekuj.deepEqual(czasy(s), [10_000, 9_000]);
    s.doRundy3();
    oczekuj.deepEqual(czasy(s), [10_000, 10_000]);
  });

  scenariusz("Zakładając cudzą ofertę, wtedy licytacja.buforMs podaje pozostały czas bufora (0–1000)", () => {
    const bufor = (s, litera) => s.widok(litera).licytacja.buforMs;
    const s = zakladajac();
    oczekuj.equal(bufor(s, "A"), 0, "bez ofert nie ma bufora");
    s.oferta("B", 200);
    oczekuj.equal(bufor(s, "A"), 1_000);
    oczekuj.equal(bufor(s, "B"), 0, "własna oferta nie włącza bufora u jej autora");
    s.mija(400);
    oczekuj.equal(bufor(s, "A"), 600);
    s.mija(5_000);
    oczekuj.equal(bufor(s, "A"), 0);
  });

  scenariusz("Zakładając runda 2, wtedy licytacja.czekamyNa podaje miejsca graczy, którzy mogą jeszcze złożyć ofertę (bez zablokowanych i tych, którzy złożyli)", () => {
    const s = zakladajac().doRundy2();
    const czekamy = () => s.widok("A").licytacja.czekamyNa;
    oczekuj.deepEqual(czekamy(), [G.A, G.B, G.C, G.D]);
    s.oferta("B", 100);
    oczekuj.deepEqual(czekamy(), [G.A, G.C, G.D]);
    s.blokuje("A", "C");
    oczekuj.deepEqual(czekamy(), [G.A, G.D]);
    s.gracz("D").gotowka = 0;
    oczekuj.deepEqual(czekamy(), [G.A], "bez gotówki na najniższą ofertę nie ma na co czekać");
  });

  scenariusz("Zakładając koniec licytacji, wtedy wpis historia[] zawiera efekty z gry (premia Inków, straty Orientu, odnowienie Blokera)", () => {
    const efektyPo = (kartaStolu, opcje = {}) => {
      const s = zakladajac({ karta: kartaStolu, ...opcje }).oferta("A", 100).mija(10_000);
      const [wpis] = s.widok("B").historia;
      oczekuj.equal(wpis.karty[0].lot, k(kartaStolu));
      return wpis.efekty;
    };
    oczekuj.deepEqual(efektyPo("inkowie 1"), [{ typ: "premia-inkow", gracz: G.A, kwota: 50 }]);
    oczekuj.deepEqual(efektyPo("orient 1", { gotowka: { C: 20 } }), [{
      typ: "strata-orientu", gracz: G.A, kwota: 50,
      straty: [{ gracz: G.B, kwota: 50 }, { gracz: G.C, kwota: 20 }, { gracz: G.D, kwota: 50 }],
    }]);
    oczekuj.deepEqual(efektyPo("slowianie 1", { bloker: { A: "uzyty" } }), [{ typ: "odswiezenie-blokera", gracz: G.A }]);
    oczekuj.deepEqual(efektyPo("egipt 1"), [], "premia Egiptu dopiero na koniec");
    oczekuj.deepEqual(zakladajac().mija(10_000).widok("B").historia[0].efekty, [], "karta bez ofert");
  });
});

cecha("Odpowiedź błędu z kodem", () => {
  const srodowisko = { teraz: 0, ziarno: 1 };
  const lobby = (akcje) => akcje.reduce((o, [token, akcja]) => akcjaLobby(o.stan, token, akcja), { stan: nowyStol() });
  const siada = (token, miejsce, pseudonim = token) => [token, { typ: "usiadz", miejsce, pseudonim }];
  const czworo = ["a", "b", "c", "d"].map((t, i) => siada(t, i));

  const przebija = { typ: "przebij", nad: 200, podbicie: 50 };
  const dogrywka = () => zakladajac().doRundy2().oferta("A", 100).oferta("B", 100).ujawnij().mija(3_000);
  const przypadki = {
    uprzedzil: [() => zakladajac().oferta("B", 200).oferta("C", 250).gdy("A", przebija), "Ktoś Cię uprzedził"],
    juzZablokowany: [() => zakladajac().blokuje("A", "D").blokuje("B", "D"), "Ten gracz jest już zablokowany przez innego gracza"],
    zablokowany: [() => zakladajac().oferta("B", 200).blokuje("B", "A").gdy("A", przebija), "Jesteś zablokowany w tej licytacji"],
    prowadzisz: [() => zakladajac().oferta("A", 200).gdy("A", przebija), "Twoja oferta już prowadzi"],
    brakGotowki: [() => zakladajac({ gotowka: { A: 210 } }).oferta("B", 200).gdy("A", przebija), "Nie masz tyle gotówki"],
    blokerUzyty: [() => zakladajac({ bloker: { A: "uzyty" } }).blokuje("A", "B"), "Twój Bloker jest już użyty"],
    dogrywkaBezBlokad: [() => dogrywka().blokuje("A", "B"), "Po ogłoszeniu ofert nie można blokować"],
    // brakStolu: test/server/stol.test.js (o istnieniu stołu wie tylko serwer).
    stolPelny: [() => lobby([...czworo, siada("e", 2)]), "Stół jest pełny"],
    trwaPartia: [() => lobby([...czworo, ["a", { typ: "start" }], siada("e", 2)]), "Na tym stole trwa partia"],
    pseudonimZajety: [() => lobby([siada("a", 0, "Ania"), siada("b", 1, "ania")]), "Pseudonim „ania” jest już zajęty przy tym stole"],
  };

  scenariusz("Zakładając dowolny błąd akcji, wtedy odpowiedź ma kod i dotychczasowe pole komunikat (np. uprzedzil, juzZablokowany, zablokowany, prowadzisz, brakGotowki, blokerUzyty, dogrywkaBezBlokad, stolPelny, trwaPartia, pseudonimZajety)", () => {
    for (const [kod, [sytuacja, komunikat]] of Object.entries(przypadki)) {
      const wynik = sytuacja();
      oczekuj.equal(wynik.kod, kod);
      oczekuj.equal(wynik.blad, komunikat, kod);
    }
  });

  scenariusz("Zajęte miejsce przy stole z wolnymi miejscami to nie jest pełny stół", () => {
    oczekuj.equal(lobby([siada("a", 0), siada("b", 0)]).kod, "miejsceZajete");
    oczekuj.equal(lobby([...czworo, siada("a", 1)]).kod, "miejsceZajete", "gracz przy stole tylko się przesiada");
  });

  scenariusz("Błąd partii i lobby przechodzi przez stół razem z kodem", () => {
    let stan = nowyStanStolu();
    oczekuj.equal(akcjaStolu(stan, "a", { typ: "oferta", kwota: 50 }, srodowisko).kod, "przedPartia");
    oczekuj.equal(akcjaStolu(stan, "a", { typ: "usiadz", miejsce: 0, pseudonim: "" }, srodowisko).kod, "pseudonimPusty");
    for (const akcja of [...czworo, ["a", { typ: "start" }]]) stan = akcjaStolu(stan, akcja[0], akcja[1], srodowisko).stan;
    const wynik = akcjaStolu(stan, "a", { typ: "oferta", kwota: 50 }, srodowisko);
    oczekuj.equal(wynik.kod, "brakLicytacji");
    oczekuj.equal(wynik.blad, "Teraz nie trwa licytacja");
  });

  scenariusz("Zakładając pseudonim pusty albo dłuższy niż 20 znaków, wtedy kod pseudonimPusty / pseudonimZaDlugi i tekst „Wpisz pseudonim (1–20 znaków).”", () => {
    const tekst = "Wpisz pseudonim (1–20 znaków).";
    for (const [pseudonim, kod] of [["", "pseudonimPusty"], ["  \u202E ", "pseudonimPusty"], [{ toString: 1, valueOf: 1 }, "pseudonimPusty"], ["x".repeat(21), "pseudonimZaDlugi"]]) {
      const wynik = lobby([siada("a", 0, pseudonim)]);
      oczekuj.equal(wynik.kod, kod);
      oczekuj.equal(wynik.blad, tekst);
      oczekuj.equal(wynik.stan.miejsca[0], null, "nikt nie siada");
    }
    oczekuj.equal(lobby([siada("a", 0, ` ${"x".repeat(20)} `)]).blad, null, "20 znaków po obcięciu spacji");
  });
});

cecha("Ankieta: status innych graczy", () => {
  scenariusz("Zakładając koniec partii, wtedy widok gospodarza podaje, którzy ludzie jeszcze wypełniają ankietę (tylko status, bez odpowiedzi)", () => {
    const teraz = 1_000;
    let stan = nowyStanStolu();
    const gdy = (token, akcja) => {
      const wynik = akcjaStolu(stan, token, akcja, { teraz, ziarno: 1 });
      oczekuj.equal(wynik.blad, null);
      stan = wynik.stan;
    };
    const wypelniaja = (token) => widokStolu(stan, token, new Set(), teraz).partia.wypelniajaAnkiete;
    ["a", "b", "c"].forEach((t, i) => gdy(t, { typ: "usiadz", miejsce: i, pseudonim: t }));
    gdy("a", { typ: "dodaj-bota", miejsce: 3 });
    gdy("a", { typ: "testowy", wlaczony: true });
    gdy("a", { typ: "start" });
    oczekuj.equal(wypelniaja("a"), null, "w trakcie partii nie ma ankiety");
    gdy("a", { typ: "test-koniec" });

    oczekuj.deepEqual(wypelniaja("a"), [1, 2], "inni ludzie, bez bota i samego gospodarza");
    oczekuj.equal(wypelniaja("b"), null, "tylko gospodarz");
    oczekuj.equal(wypelniaja("obcy"), null);
    gdy("b", { typ: "ankieta", odpowiedzi: { ocena: 1, najlepsze: "tajna odpowiedź" } });
    oczekuj.deepEqual(wypelniaja("a"), [2]);
    oczekuj.ok(!JSON.stringify(widokStolu(stan, "a", new Set(), teraz)).includes("tajna odpowiedź"));
    gdy("c", { typ: "ankieta-pomin" });
    oczekuj.deepEqual(wypelniaja("a"), []);
  });
});
