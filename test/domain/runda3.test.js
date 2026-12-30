// Scenariusze: runda 3 (strażnik zasad). Zatwierdzone przez Wiktora 2026-12-16:
// o zakrytej karcie widać tylko, że jest; karta wiedzy nie wskazuje jej pozycji;
// zakrytą kartę odkrywa się wszystkim po licytacji, także gdy para wychodzi z gry;
// kolejność: odkrycie → płatność → efekty karta po karcie; bot w R3 jak w R1
// (bez przycinania kwoty); po ostatniej parze ekran wyniku 3 s i etap „koniec partii”;
// po R3 tabela wartości wszystkich 30 kart, bez listy kart odłożonych.
// Przyjęte z rund 1–2: licytacja jawna jak w R1, Bloker jak w R1, w parze R3 zakryta
// jest DRUGA karta, ekran wyniku 3 s, gracz offline po prostu nie licytuje.
// Gracze A–D = miejsca 1–4. Para = [odkryta, zakryta].

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { zakladajac, k, G } from "../support/partia.js";
import { rozdaj } from "../../src/domain/partia.js";
import { nowyStanStolu, akcjaStolu, uplywStolu, terminStolu } from "../../src/domain/stol.js";

const typy = (zdarzenia) => zdarzenia.map((z) => z.typ);

// Stół na początku rundy 3 (para nr 1 właśnie odkryta).
function runda3(opcje = {}) {
  const s = zakladajac(opcje).doRundy3();
  if (opcje.para) s.ustawPare(opcje.para);
  for (const [litera, v] of Object.entries(opcje.gotowkaR3 ?? {})) s.gracz(litera).gotowka = v;
  for (const [litera, lista] of Object.entries(opcje.kolekcjaR3 ?? {})) s.gracz(litera).kolekcja = lista.map(k);
  for (const [litera, v] of Object.entries(opcje.blokerR3 ?? {})) s.gracz(litera).bloker = v;
  return s;
}

function lotyW(obiekt) {
  const loty = new Set();
  JSON.stringify(obiekt, (klucz, v) => { if (klucz === "lot") loty.add(v); return v; });
  return loty;
}
const bezWiedzy = (w) => ({ ...w, mojaWiedza: [], pokazanaWiedza: [] });

cecha("Runda 3: start rundy", () => {
  scenariusz("Runda 3 zaczyna się od pierwszej pary z rozdania: pierwsza karta odkryta, druga zakryta", () => {
    const s = runda3({ para: ["inkowie 2", "orient 4"] });
    oczekuj.equal(s.stan.runda, 3);
    const l = s.widok("A").licytacja;
    oczekuj.equal(l.karty[0].lot, k("inkowie 2"));
    oczekuj.deepEqual(l.karty[1], { zakryta: true });
    oczekuj.equal(l.pozostaloMs, 10_000);
  });

  scenariusz("Parę w rundzie 3 licytuje się jawnie, a nie w ciemno", () => {
    const s = runda3().mija(2_000).oferta("A", 100);
    oczekuj.equal(s.stan.licytacja.rodzaj, "jawna");
    oczekuj.deepEqual(s.widok("B").licytacja.najwyzsza, { gracz: G.A, kwota: 100 });
  });

  scenariusz("Pary rundy 3 odkrywa się po kolei, następną dopiero po ekranie wyniku", () => {
    const s = runda3().oferta("B", 100).mija(10_000);
    oczekuj.equal(s.stan.licytacja, null);
    s.mija(3_000);
    oczekuj.equal(s.stan.indeks, 1);
    const loty = lotyW(bezWiedzy(s.widok("A")));
    for (const lot of [...s.stan.rundy[3][2], ...s.stan.rundy[3][3]]) oczekuj.ok(!loty.has(lot));
  });
});

cecha("Runda 3: zakryta karta", () => {
  scenariusz("O zakrytej karcie gracze wiedzą tylko, że jest w parze", () => {
    const s = runda3({ para: ["inkowie 2", "orient 4"] });
    for (const litera of ["A", "B", "C", "D"]) {
      const w = bezWiedzy(s.widok(litera));
      oczekuj.ok(!lotyW(w).has(k("orient 4")));
      oczekuj.ok(!JSON.stringify(w).includes("Waza Ming"));
    }
  });

  scenariusz("Zakrytą kartę odkrywa się wszystkim zaraz po końcu licytacji", () => {
    const s = runda3({ para: ["inkowie 2", "orient 4"] }).oferta("C", 400).mija(10_000);
    const odkrycie = s.zdarzenia.find((z) => z.typ === "odkryta-zakryta");
    oczekuj.equal(odkrycie.karta.lot, k("orient 4"));
    for (const litera of ["A", "B", "C", "D"]) {
      oczekuj.equal(s.widok(litera).wynik.karty[1].lot, k("orient 4"));
    }
  });

  scenariusz("Zakrytą kartę pary bez ofert też się odkrywa, a para wychodzi z gry w całości", () => {
    const s = runda3({ para: ["egipt 1", "unikaty 5"] });
    const przed = s.stan.gracze.map((g) => g.gotowka);
    s.mija(10_000);
    oczekuj.equal(s.zdarzenia[0].typ, "odkryta-zakryta");
    oczekuj.equal(s.widok("A").wynik.karty[1].lot, k("unikaty 5"));
    oczekuj.ok(s.stan.wyszly.includes(k("egipt 1")) && s.stan.wyszly.includes(k("unikaty 5")));
    oczekuj.deepEqual(s.stan.gracze.map((g) => g.gotowka), przed);
  });

  scenariusz("Zakryta karta jest ustalona przy rozdaniu", () => {
    const zOfertami = zakladajac({ ziarno: 7 }).oferta("A", 300).doRundy3();
    const bezOfert = zakladajac({ ziarno: 7 }).doRundy3();
    oczekuj.deepEqual(zOfertami.stan.rundy[3], bezOfert.stan.rundy[3]);
    oczekuj.deepEqual(zOfertami.stan.licytacja.karty, bezOfert.stan.licytacja.karty);
  });

  scenariusz("Karta wiedzy nie wskazuje, której karty dotyczy zakryta karta", () => {
    const s = runda3({ para: ["inkowie 2", "orient 4"] });
    for (const litera of ["A", "B", "C", "D"]) {
      for (const w of s.widok(litera).mojaWiedza) {
        oczekuj.deepEqual(Object.keys(w).sort(), ["karta", "kategoria", "pokazanoKomu", "pozycje", "rodzaj"]);
        for (const p of w.pozycje) oczekuj.deepEqual(Object.keys(p).sort(), ["lot", "nazwa", "nr", "wartosc"]);
      }
    }
  });
});

cecha("Runda 3: licytacja jawna pary", () => {
  scenariusz("Zwycięzca płaci jedną cenę za obie karty pary", () => {
    const s = runda3({ para: ["egipt 3", "polinezja 2"], gotowkaR3: { A: 1200 } }).oferta("A", 600).mija(10_000);
    oczekuj.equal(s.gracz("A").gotowka, 600);
    oczekuj.deepEqual(s.gracz("A").kolekcja, [k("egipt 3"), k("polinezja 2")]);
  });

  scenariusz("Oferty w rundzie 3 podlegają tym samym regułom kwot co w rundzie 1", () => {
    const s = runda3({ gotowkaR3: { B: 650 } });
    oczekuj.ok(s.oferta("B", 5).blad);
    s.oferta("A", 100);
    oczekuj.ok(s.oferta("B", 100).blad);
    oczekuj.ok(s.oferta("B", 125).blad);
    oczekuj.ok(s.oferta("B", 700).blad);
    oczekuj.equal(s.oferta("B", 110).blad, null);
  });

  scenariusz("Każda przyjęta oferta na parę restartuje timer 10 s", () => {
    const s = runda3({ para: ["egipt 3", "egipt 4"] }).mija(8_000).oferta("A", 100).mija(7_000).oferta("C", 200).mija(9_000);
    oczekuj.ok(s.stan.licytacja, "o t = 24 s licytacja trwa");
    s.mija(1_000);
    oczekuj.equal(s.gracz("C").kolekcja.length, 2);
  });

  scenariusz("Gracz z najwyższą ofertą na parę nie podbija sam siebie", () => {
    const s = runda3().oferta("D", 300).mija(2_000).oferta("D", 350);
    oczekuj.ok(s.blad);
    oczekuj.deepEqual(s.widok("A").licytacja.najwyzsza, { gracz: G.D, kwota: 300 });
    oczekuj.equal(s.widok("A").licytacja.pozostaloMs, 8_000);
  });
});

cecha("Runda 3: efekty pary", () => {
  scenariusz("Najpierw odkrycie zakrytej karty, potem płatność, potem efekty karta po karcie", () => {
    const s = runda3({ para: ["inkowie 1", "orient 2"], kolekcjaR3: { B: ["orient 5"] } }).oferta("B", 300).mija(10_000);
    oczekuj.deepEqual(typy(s.zdarzenia), ["odkryta-zakryta", "wygrana", "premia-inkow", "strata-orientu"]);
    const orient = s.zdarzenia.find((z) => z.typ === "strata-orientu");
    oczekuj.equal(orient.kwota, 100);
  });

  scenariusz("Zakryta karta Inków daje premię według liczby kart Inków w kolekcji", () => {
    const s = runda3({ para: ["inkowie 2", "inkowie 4"], kolekcjaR3: { A: ["inkowie 1"] }, gotowkaR3: { A: 900 } })
      .oferta("A", 500).mija(10_000);
    oczekuj.equal(s.gracz("A").gotowka, 700);
  });

  scenariusz("Zakryta karta Orientu zabiera innym graczom, nie poniżej zera", () => {
    const s = runda3({
      para: ["egipt 1", "orient 3"],
      kolekcjaR3: { B: ["orient 1"] },
      gotowkaR3: { A: 800, B: 1000, C: 60, D: 0 },
    }).oferta("B", 250).mija(10_000);
    oczekuj.deepEqual([s.gracz("A").gotowka, s.gracz("C").gotowka, s.gracz("D").gotowka], [700, 0, 0]);
  });

  scenariusz("Zakryta karta Słowian odświeża Blokera zwycięzcy", () => {
    const s = runda3({ para: ["polinezja 1", "slowianie 3"] }).blokuje("C", "D").oferta("C", 100).mija(10_000);
    oczekuj.equal(s.gracz("C").bloker, "gotowy");
    s.mija(3_000);
    oczekuj.equal(s.blokuje("C", "A").blad, null, "Bloker działa w następnej parze");
  });

  scenariusz("Zakryta karta bez efektu natychmiastowego trafia tylko do kolekcji", () => {
    const s = runda3({ para: ["unikaty 2", "egipt 5"] }).oferta("D", 450).mija(10_000);
    oczekuj.deepEqual(s.gracz("D").kolekcja, [k("unikaty 2"), k("egipt 5")]);
    oczekuj.deepEqual(typy(s.zdarzenia), ["odkryta-zakryta", "wygrana"]);
  });
});

cecha("Runda 3: Bloker", () => {
  scenariusz("Blokada w rundzie 3 działa w dowolnym momencie licytacji i restartuje timer", () => {
    const s = runda3().mija(3_000).oferta("A", 200).mija(6_000).blokuje("C", "A");
    oczekuj.equal(s.blad, null);
    oczekuj.equal(s.widok("B").licytacja.pozostaloMs, 10_000);
    s.mija(9_999);
    oczekuj.ok(s.stan.licytacja, "trwa do t = 19 s");
  });

  scenariusz("Oferty zablokowanego przestają się liczyć także w licytacji pary", () => {
    const s = runda3({ para: ["orient 1", "egipt 2"] }).oferta("B", 300).oferta("A", 400).blokuje("C", "A").mija(10_000);
    oczekuj.equal(s.gracz("B").kolekcja.length, 2);
    oczekuj.equal(s.gracz("A").kolekcja.length, 0);
  });

  scenariusz("Bloker odświeżony we wcześniejszej rundzie można użyć w rundzie 3", () => {
    const s = runda3({ blokerR3: { A: "gotowy" } }).blokuje("A", "D");
    oczekuj.equal(s.blad, null);
    oczekuj.equal(s.gracz("A").bloker, "uzyty");
  });

  scenariusz("Między licytacjami par blokować nie można", () => {
    const s = runda3().oferta("A", 100).mija(10_000).blokuje("B", "D");
    oczekuj.ok(s.blad);
    oczekuj.equal(s.gracz("B").bloker, "gotowy");
  });
});

cecha("Runda 3: gracz offline", () => {
  scenariusz("Gra toczy się dalej bez gracza, który jest offline w rundzie 3", () => {
    const s = runda3().oferta("A", 200).mija(10_000).mija(3_000);
    oczekuj.equal(s.gracz("A").kolekcja.length, 2);
    oczekuj.equal(s.stan.indeks, 1);
  });

  scenariusz("Gracz, który wraca w trakcie licytacji pary, widzi stan bez zakrytej karty", () => {
    const s = runda3({ para: ["slowianie 2", "egipt 4"] }).oferta("B", 350).mija(4_000);
    const w = s.widok("D");
    oczekuj.equal(w.licytacja.karty[0].lot, k("slowianie 2"));
    oczekuj.deepEqual(w.licytacja.karty[1], { zakryta: true });
    oczekuj.deepEqual(w.licytacja.najwyzsza, { gracz: G.B, kwota: 350 });
    oczekuj.equal(w.licytacja.pozostaloMs, 6_000);
    oczekuj.equal(s.oferta("D", 400).blad, null);
  });
});

cecha("Runda 3: boty", () => {
  // Ania na miejscu 1, boty 2–4; czas płynie jak na serwerze aż do pierwszej pary R3.
  function stolZBotamiWR3(ziarno, podmien) {
    const env = { teraz: 0, ziarno, ziarnoBotow: [1, 2, 3, 4] };
    let stan = nowyStanStolu();
    stan = akcjaStolu(stan, "a", { typ: "usiadz", miejsce: 0, pseudonim: "Ania" }, env).stan;
    for (const m of [1, 2, 3]) stan = akcjaStolu(stan, "a", { typ: "dodaj-bota", miejsce: m }, env).stan;
    stan = akcjaStolu(stan, "a", { typ: "start" }, env).stan;
    let teraz = 0;
    while (stan.partia.runda < 3 || !stan.partia.licytacja) {
      teraz = terminStolu(stan);
      stan = uplywStolu(stan, teraz).stan;
    }
    if (podmien) stan.partia.licytacja.karty[1] = podmien(stan.partia.licytacja.karty);
    const zdarzenia = [];
    const koniec = teraz + 10_000;
    for (;;) {
      const t = terminStolu(stan);
      if (t === null || t > koniec || stan.partia.indeks > 0) break;
      teraz = t;
      const w = uplywStolu(stan, teraz);
      stan = w.stan;
      zdarzenia.push(...w.zdarzenia);
    }
    return { stan, oferty: zdarzenia.filter((z) => z.typ === "oferta") };
  }

  scenariusz("Bot rzuca na parę rundy 3 jedną ofertę jak na kartę rundy 1", () => {
    for (let z = 0; z < 15; z++) {
      const { oferty } = stolZBotamiWR3(z);
      const gracze = oferty.map((o) => o.gracz);
      oczekuj.equal(new Set(gracze).size, gracze.length, "najwyżej jedna oferta na bota");
      for (const o of oferty) oczekuj.ok(o.kwota >= 100 && o.kwota <= 300 && o.kwota % 50 === 0);
    }
  });

  scenariusz("Plan bota nie zależy od zakrytej karty", () => {
    for (let z = 0; z < 10; z++) {
      const a = stolZBotamiWR3(z);
      const b = stolZBotamiWR3(z, ([pierwsza, druga]) => (druga === 30 ? 29 : 30));
      oczekuj.deepEqual(a.oferty, b.oferty);
    }
  });
});

cecha("Koniec rundy 3", () => {
  scenariusz("Po czwartej parze runda 3 się kończy i partia przechodzi do etapu „koniec partii”", () => {
    const s = runda3();
    for (let i = 0; i < 3; i++) s.pominLicytacje();
    const gotowka = s.stan.gracze.map((g) => g.gotowka);
    s.pominLicytacje();
    oczekuj.ok(typy(s.zdarzenia).includes("koniec-rundy"));
    oczekuj.ok(typy(s.zdarzenia).includes("koniec-partii"));
    oczekuj.equal(s.stan.koniecPartii, true);
    oczekuj.equal(s.stan.licytacja, null);
    oczekuj.deepEqual(s.stan.gracze.map((g) => g.gotowka), gotowka, "bez dopłaty");
    oczekuj.equal(s.widok("A").koniecPartii, true);
  });

  scenariusz("Po rundzie 3 wszyscy dostają tabelę wartości, ale nie listę kart odłożonych", () => {
    const s = runda3();
    for (let i = 0; i < 4; i++) s.pominLicytacje();
    const w = s.widok("A");
    oczekuj.equal(w.tabelaWartosci.length, 30);
    oczekuj.ok(w.tabelaWartosci.every((x) => typeof x.wartosc === "number" && x.lot));
    oczekuj.ok(!JSON.stringify(w).includes("odlozone"));
    oczekuj.ok(!w.tabelaWartosci.some((x) => "odlozona" in x));
  });

  scenariusz("Po końcu rundy 3 nie można licytować ani blokować", () => {
    const s = runda3();
    for (let i = 0; i < 4; i++) s.pominLicytacje();
    oczekuj.ok(s.oferta("A", 100).blad);
    oczekuj.ok(s.blokuje("B", "C").blad);
    oczekuj.equal(s.gracz("B").bloker, "gotowy");
  });
});

cecha("Widok gracza w rundzie 3", () => {
  scenariusz("Zakryta karta nie trafia do żadnego widoku ani zdarzenia przed końcem licytacji", () => {
    const zakryta = k("orient 4");
    const s = zakladajac().oferta("A", 100);
    // Zdarzenia aż do odkrycia pary nr 1 rundy 3 (w tym zdarzenie „odkryta”).
    const zebrane = [];
    while (s.stan.runda < 3) { s.pominLicytacje(); zebrane.push(...s.zdarzenia); }
    s.ustawPare(["inkowie 2", "orient 4"]);
    // Zdarzenie odkrycia pary zostało już wysłane: sprawdzamy je dla rzeczywistej drugiej karty.
    const prawdziwaZakryta = s.stan.rundy[3][0][1];
    oczekuj.ok(!lotyW(zebrane).has(prawdziwaZakryta) || s.stan.wyszly.includes(prawdziwaZakryta));
    s.oferta("A", 100).oferta("B", 150).oferta("C", 200).oferta("D", 250).blokuje("C", "B");
    zebrane.push(...s.zdarzenia);
    s.mija(9_000);
    zebrane.push(...s.zdarzenia);
    for (const litera of ["A", "B", "C", "D"]) oczekuj.ok(!lotyW(bezWiedzy(s.widok(litera))).has(zakryta));
    oczekuj.ok(!lotyW(zebrane.filter((z) => z.typ !== "wygrana" && z.typ !== "wyszla")).has(zakryta));
  });

  scenariusz("Zdarzenie odkrycia pary rundy 3 nie zawiera zakrytej karty", () => {
    const s = zakladajac();
    while (s.stan.runda < 3) s.pominLicytacje();
    const odkryta = s.zdarzenia.find((z) => z.typ === "odkryta" && z.runda === 3);
    const [, druga] = s.stan.rundy[3][0];
    oczekuj.ok(odkryta);
    oczekuj.ok(!lotyW(odkryta).has(druga) && !JSON.stringify(odkryta).includes(`${druga}]`));
    oczekuj.deepEqual(odkryta.karty, [s.stan.rundy[3][0][0]]);
  });

  scenariusz("Po końcu licytacji zakryta karta jest w widoku i zdarzeniu u wszystkich", () => {
    const s = runda3({ para: ["inkowie 2", "orient 4"] }).mija(10_000);
    oczekuj.ok(lotyW(s.zdarzenia).has(k("orient 4")));
    for (const litera of ["A", "B", "C", "D"]) oczekuj.ok(lotyW(s.widok(litera).wynik).has(k("orient 4")));
  });

  scenariusz("Gracz nie widzi par rundy 3, które nie zostały jeszcze odkryte", () => {
    const s = runda3().pominLicytacje();
    const loty = lotyW(bezWiedzy(s.widok("A")));
    for (const lot of [...s.stan.rundy[3][2], ...s.stan.rundy[3][3]]) oczekuj.ok(!loty.has(lot));
    oczekuj.ok(!loty.has(s.stan.rundy[3][1][1]), "zakryta karta pary nr 2");
  });

  scenariusz("Odkrycie zakrytej karty nie ujawnia jej wartości przed końcem partii", () => {
    const s = runda3({ para: ["inkowie 2", "orient 4"] }).mija(10_000);
    const w = s.widok("A");
    let wartosci = 0;
    JSON.stringify(w, (klucz, v) => { if (klucz === "wartosc") wartosci++; return v; });
    oczekuj.equal(wartosci, 10);
    oczekuj.equal(w.tabelaWartosci, null);
  });
});

cecha("Koniec partii: akcje", () => {
  scenariusz("Po końcu partii nie można też pokazywać kart wiedzy", () => {
    const s = runda3();
    for (let i = 0; i < 4; i++) s.pominLicytacje();
    oczekuj.ok(s.gdy("A", { typ: "pokaz-wiedze", karta: 0, komu: [G.B] }).blad);
  });
});
