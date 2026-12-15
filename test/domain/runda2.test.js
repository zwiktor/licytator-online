// Scenariusze: przygotowanie do partii i runda 2 (strażnik zasad).
// Zatwierdzone przez Wiktora 2026-12-16: zbieranie ofert zawsze pełne 30 s; oferta w ciemno
// ostateczna; dogrywka od kwoty remisowej, bez podbicia rozstrzyga losowanie; w dogrywce
// wszyscy remisujący; oferta zablokowanego nie liczy się i nie jest ujawniana; blokada w R2
// nie zmienia timera, w dogrywce zakazana; dwie karty tej samej kategorii liczą się po kolei;
// bot w R2: jedna oferta 100–300 przycięta do gotówki, w dogrywce nie podbija;
// minuta na przygotowanie przed rundą 1.
// Gracze A–D = miejsca 1–4. Para = [pierwsza, druga] karta w kolejności z rozdania.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { zakladajac, k, G } from "../support/partia.js";
import { rozdaj, akcjaPartii, uplyw, widokPartii } from "../../src/domain/partia.js";

const typy = (zdarzenia) => zdarzenia.map((z) => z.typ);

// Stół na początku rundy 2 (para nr 1 właśnie odkryta).
function runda2(opcje = {}) {
  const s = zakladajac(opcje).doRundy2();
  if (opcje.para) s.ustawPare(opcje.para);
  for (const [litera, v] of Object.entries(opcje.gotowkaR2 ?? {})) s.gracz(litera).gotowka = v;
  for (const [litera, lista] of Object.entries(opcje.kolekcjaR2 ?? {})) s.gracz(litera).kolekcja = lista.map(k);
  for (const [litera, v] of Object.entries(opcje.blokerR2 ?? {})) s.gracz(litera).bloker = v;
  return s;
}

const oferty = (s, mapa) => {
  for (const [litera, kwota] of Object.entries(mapa)) s.oferta(litera, kwota);
  return s;
};

cecha("Przygotowanie do partii", () => {
  scenariusz("Po rozdaniu jest minuta na przygotowanie, zanim ruszy licytacja", () => {
    const stan = rozdaj({ scenariusz: "2", ziarno: 1, teraz: 0 });
    oczekuj.equal(stan.licytacja, null);
    const widok = widokPartii(stan, G.A, 15_000);
    oczekuj.equal(widok.przygotowanie.pozostaloMs, 45_000);
    oczekuj.equal(widok.mojaWiedza.length, 2, "karty wiedzy widać od razu");
  });

  scenariusz("W czasie przygotowania nie można licytować ani blokować, ale można pokazać kartę wiedzy", () => {
    const stan = rozdaj({ scenariusz: "2", ziarno: 1, teraz: 0 });
    oczekuj.ok(akcjaPartii(stan, G.A, { typ: "oferta", kwota: 100 }, 1_000).blad);
    oczekuj.ok(akcjaPartii(stan, G.A, { typ: "blokuj", cel: G.B }, 1_000).blad);
    oczekuj.equal(akcjaPartii(stan, G.A, { typ: "pokaz-wiedze", karta: 0, komu: [G.B] }, 1_000).blad, null);
  });

  scenariusz("Po 60 s odkrywa się pierwsza karta rundy 1 z timerem 10 s", () => {
    const stan = rozdaj({ scenariusz: "2", ziarno: 1, teraz: 0 });
    oczekuj.equal(uplyw(stan, 59_999).stan.licytacja, null);
    const { stan: po, zdarzenia } = uplyw(stan, 60_000);
    oczekuj.deepEqual(typy(zdarzenia), ["odkryta"]);
    oczekuj.deepEqual(po.licytacja.karty, [po.rundy[1][0]]);
    oczekuj.equal(widokPartii(po, G.A, 60_000).licytacja.pozostaloMs, 10_000);
  });
});

cecha("Runda 2: start rundy", () => {
  scenariusz("Runda 2 zaczyna się od odkrycia pierwszej pary z rozdania", () => {
    const s = runda2();
    oczekuj.equal(s.stan.runda, 2);
    oczekuj.equal(s.stan.indeks, 0);
    oczekuj.deepEqual(s.stan.licytacja.karty, s.stan.rundy[2][0]);
    oczekuj.equal(s.stan.licytacja.rodzaj, "ciemno");
  });

  scenariusz("Po odkryciu pary wszyscy mają wspólne 30 s na oferty w ciemno", () => {
    const s = runda2().mija(29_999);
    oczekuj.ok(s.stan.licytacja);
    oczekuj.equal(s.widok("C").licytacja.pozostaloMs, 1);
  });

  scenariusz("Pary odkrywa się po kolei, jedna na raz", () => {
    const loty = lotyWWidoku(runda2().widok("A"));
    const [p1, p2, p3, p4] = runda2().stan.rundy[2];
    for (const lot of p1) oczekuj.ok(loty.has(lot));
    for (const lot of [...p2, ...p3, ...p4]) oczekuj.ok(!loty.has(lot));
  });
});

cecha("Runda 2: oferty w ciemno", () => {
  scenariusz("Oferta w ciemno jest ukryta przed innymi do ujawnienia", () => {
    const s = runda2({ para: ["egipt 2", "orient 4"], gotowkaR2: { A: 1500 } }).oferta("A", 400);
    oczekuj.equal(s.blad, null);
    const widokB = s.widok("B");
    oczekuj.deepEqual(widokB.licytacja.zlozyli, [G.A]);
    oczekuj.ok(!JSON.stringify(widokB).includes("400"), "kwoty A nie ma w widoku B");
  });

  scenariusz("Zdarzenie o złożonej ofercie w ciemno nie zdradza kwoty", () => {
    const s = runda2().oferta("A", 350);
    oczekuj.deepEqual(s.zdarzenia, [{ typ: "oferta-w-ciemno", gracz: G.A }]);
  });

  scenariusz("Oferta w ciemno musi wynosić co najmniej 50 i być wielokrotnością 50", () => {
    oczekuj.ok(runda2().oferta("A", 40).blad);
    oczekuj.ok(runda2().oferta("A", 275).blad);
    oczekuj.equal(runda2().oferta("A", 50).blad, null);
  });

  scenariusz("Oferta w ciemno nie może przekraczać gotówki gracza", () => {
    oczekuj.ok(runda2({ gotowkaR2: { A: 700 } }).oferta("A", 750).blad);
    oczekuj.equal(runda2({ gotowkaR2: { A: 700 } }).oferta("A", 700).blad, null);
  });

  scenariusz("W ofertach w ciemno nie obowiązuje minimalne podbicie względem innych graczy", () => {
    const s = runda2().oferta("B", 300).oferta("A", 300);
    oczekuj.equal(s.blad, null);
  });

  scenariusz("Każdy gracz składa jedną ofertę i nie może jej zmienić ani wycofać", () => {
    const s = runda2().mija(5_000).oferta("A", 400).mija(5_000).oferta("A", 500);
    oczekuj.ok(s.blad);
    oczekuj.equal(s.widok("A").licytacja.mojaOferta, 400);
  });

  scenariusz("Po 30 s zbieranie ofert kończy się bez względu na to, kto złożył", () => {
    const s = oferty(runda2({ para: ["egipt 1", "egipt 3"] }), { A: 100, B: 200, C: 300 }).mija(30_000);
    oczekuj.equal(s.stan.licytacja, null);
    oczekuj.equal(s.widok("A").wynik.zwyciezca, G.C);
  });

  scenariusz("Ujawnienie następuje zawsze po pełnych 30 s, nawet gdy wszyscy złożyli wcześniej", () => {
    const s = oferty(runda2(), { A: 100, B: 200, C: 300, D: 150 }).mija(12_000);
    oczekuj.ok(s.stan.licytacja, "zbieranie trwa");
    oczekuj.equal(s.widok("A").licytacja.pozostaloMs, 18_000);
  });

  scenariusz("Oferty złożonej po końcu zbierania nie przyjmuje się", () => {
    const s = runda2().mija(30_000).oferta("A", 300);
    oczekuj.ok(s.blad);
  });
});

cecha("Runda 2: ujawnienie i wynik", () => {
  scenariusz("Wszystkie oferty są ujawniane naraz po końcu zbierania", () => {
    const s = oferty(runda2({ para: ["egipt 2", "egipt 4"] }), { A: 300, B: 450, C: 200, D: 100 }).mija(30_000);
    oczekuj.deepEqual(
      s.widok("D").wynik.oferty.map((o) => [o.gracz, o.kwota]).sort(),
      [[G.A, 300], [G.B, 450], [G.C, 200], [G.D, 100]].sort()
    );
  });

  scenariusz("Najwyższa oferta wygrywa obie karty pary i płaci swoją ofertę raz", () => {
    const s = oferty(runda2({ para: ["egipt 2", "egipt 4"], gotowkaR2: { A: 1500, B: 1500, C: 1500, D: 1500 } }),
      { A: 300, B: 450, C: 200, D: 100 }).mija(30_000);
    oczekuj.deepEqual(s.gracz("B").kolekcja, [k("egipt 2"), k("egipt 4")]);
    oczekuj.deepEqual(s.stan.gracze.map((g) => g.gotowka), [1500, 1050, 1500, 1500]);
  });

  scenariusz("Jedyna oferta wygrywa parę", () => {
    const s = runda2({ para: ["egipt 2", "egipt 4"] }).oferta("C", 50).mija(30_000);
    oczekuj.equal(s.gracz("C").kolekcja.length, 2);
  });

  scenariusz("Para bez ofert wychodzi z gry w całości", () => {
    const s = runda2({ para: ["polinezja 1", "unikaty 3"] });
    const przed = s.stan.gracze.map((g) => g.gotowka);
    s.mija(30_000);
    oczekuj.ok(s.stan.wyszly.includes(k("polinezja 1")) && s.stan.wyszly.includes(k("unikaty 3")));
    oczekuj.deepEqual(s.stan.gracze.map((g) => g.gotowka), przed);
  });

  scenariusz("Po ekranie wyniku pary odkrywa się następna para", () => {
    const s = runda2().oferta("B", 100).mija(30_000).mija(3_000);
    oczekuj.equal(s.stan.indeks, 1);
    oczekuj.deepEqual(s.stan.licytacja.karty, s.stan.rundy[2][1]);
    oczekuj.equal(s.widok("A").licytacja.pozostaloMs, 30_000);
  });
});

cecha("Runda 2: efekty pary", () => {
  scenariusz("Dwie karty Inków w parze dają dwie kolejne premie Inków", () => {
    const s = runda2({ para: ["inkowie 1", "inkowie 3"], gotowkaR2: { A: 1500 } }).oferta("A", 600).mija(30_000);
    oczekuj.equal(s.gracz("A").gotowka, 1050);
  });

  scenariusz("Dwie karty Orientu w parze dają dwie kolejne straty, każda do zera", () => {
    const s = runda2({
      para: ["orient 2", "orient 5"],
      kolekcjaR2: { A: ["orient 1"] },
      gotowkaR2: { A: 1000, B: 1000, C: 120, D: 0 },
    }).oferta("A", 100).mija(30_000);
    oczekuj.deepEqual([s.gracz("B").gotowka, s.gracz("C").gotowka, s.gracz("D").gotowka], [750, 0, 0]);
  });

  scenariusz("Para Inkowie + Orient rozlicza oba efekty", () => {
    const s = runda2({
      para: ["inkowie 4", "orient 1"],
      kolekcjaR2: { A: ["inkowie 1", "orient 2", "orient 3"] },
      gotowkaR2: { A: 1000, B: 500, C: 500, D: 500 },
    }).oferta("A", 400).mija(30_000);
    oczekuj.deepEqual(s.stan.gracze.map((g) => g.gotowka), [700, 350, 350, 350]);
  });

  scenariusz("Najpierw płatność za parę, potem efekty jej kart w kolejności kart w parze", () => {
    const s = runda2({ para: ["egipt 3", "inkowie 2"], gotowkaR2: { A: 500 } }).oferta("A", 500).mija(30_000);
    oczekuj.equal(s.gracz("A").gotowka, 50);
    oczekuj.deepEqual(typy(s.zdarzenia).slice(0, 3), ["ujawnienie", "wygrana", "premia-inkow"]);
  });

  scenariusz("Dwie karty Słowian w parze odświeżają Blokera tylko raz", () => {
    const s = runda2({ para: ["slowianie 2", "slowianie 5"], blokerR2: { C: "uzyty" } }).oferta("C", 100).mija(30_000);
    oczekuj.equal(s.gracz("C").bloker, "gotowy");
    oczekuj.equal(typy(s.zdarzenia).filter((t) => t === "odswiezenie-blokera").length, 1);
  });

  scenariusz("Karty bez efektu natychmiastowego trafiają tylko do kolekcji", () => {
    const s = runda2({ para: ["egipt 1", "polinezja 4"] }).oferta("D", 100).mija(30_000);
    oczekuj.deepEqual(s.gracz("D").kolekcja, [k("egipt 1"), k("polinezja 4")]);
    oczekuj.deepEqual(typy(s.zdarzenia), ["ujawnienie", "wygrana"]);
  });
});

cecha("Runda 2: dogrywka", () => {
  const remisBD = () => oferty(runda2({ para: ["inkowie 2", "inkowie 4"] }), { A: 300, B: 450, C: 200, D: 450 }).mija(30_000);

  scenariusz("Remis najwyższych ofert uruchamia dogrywkę tylko dla remisujących", () => {
    const s = remisBD();
    oczekuj.deepEqual(s.widok("A").wynik.remis, [G.B, G.D]);
    s.mija(3_000);
    const l = s.widok("A").licytacja;
    oczekuj.equal(l.rodzaj, "dogrywka");
    oczekuj.deepEqual(l.uczestnicy, [G.B, G.D]);
    oczekuj.equal(l.prog, 450);
    oczekuj.equal(l.najwyzsza, null);
    oczekuj.equal(l.pozostaloMs, 10_000);
  });

  scenariusz("W dogrywce nie licytują gracze spoza remisu", () => {
    oczekuj.ok(remisBD().mija(3_000).oferta("A", 500).blad);
  });

  scenariusz("Pierwsza oferta w dogrywce musi przebić kwotę remisową o co najmniej 50", () => {
    const s = remisBD().mija(3_000);
    oczekuj.ok(s.oferta("B", 450).blad);
    oczekuj.ok(s.oferta("B", 480).blad);
    oczekuj.equal(s.oferta("B", 500).blad, null);
  });

  scenariusz("Dogrywka toczy się jak licytacja jawna, a zwycięzca płaci ostatnią ofertę", () => {
    const s = remisBD().mija(3_000);
    const gotowkaD = s.gracz("D").gotowka;
    s.mija(4_000).oferta("B", 500).mija(5_000).oferta("D", 600).mija(9_999);
    oczekuj.ok(s.stan.licytacja, "oferta D restartuje 10 s");
    s.mija(1);
    oczekuj.equal(s.gracz("D").kolekcja.length, 2);
    oczekuj.equal(s.gracz("D").gotowka, gotowkaD - 600 + 50 + 100);
  });

  scenariusz("Remisujący bez gotówki na podbicie może tylko czekać", () => {
    const s = oferty(runda2({ para: ["egipt 1", "egipt 2"], gotowkaR2: { D: 450 } }), { B: 450, D: 450 }).mija(33_000);
    oczekuj.ok(s.oferta("D", 500).blad);
    s.oferta("B", 500).mija(10_000);
    oczekuj.equal(s.gracz("B").kolekcja.length, 2);
  });

  scenariusz("Dogrywka bez podbicia rozstrzyga się losowaniem między remisującymi za kwotę remisową", () => {
    const zwyciezcy = new Set();
    for (let z = 1; z <= 20; z++) {
      const s = oferty(runda2({ ziarno: z, para: ["egipt 1", "egipt 2"], gotowkaR2: { B: 1000, D: 1000 } }), { B: 450, D: 450 })
        .mija(33_000).mija(10_000);
      const w = s.widok("A").wynik;
      oczekuj.ok([G.B, G.D].includes(w.zwyciezca));
      oczekuj.equal(w.cena, 450);
      oczekuj.equal(w.losowanie, true);
      oczekuj.equal(s.gracz(w.zwyciezca === G.B ? "B" : "D").gotowka, 550);
      zwyciezcy.add(w.zwyciezca);
    }
    oczekuj.equal(zwyciezcy.size, 2, "losowanie trafia raz w B, raz w D");
  });

  scenariusz("Remis trzech graczy daje dogrywkę we trzech", () => {
    const s = oferty(runda2(), { A: 500, B: 500, C: 500, D: 300 }).mija(33_000);
    oczekuj.deepEqual(s.widok("D").licytacja.uczestnicy, [G.A, G.B, G.C]);
  });

  scenariusz("Remis niższych ofert nie ma znaczenia", () => {
    const s = oferty(runda2({ para: ["egipt 1", "egipt 2"] }), { A: 300, B: 300, C: 200, D: 600 }).mija(30_000);
    oczekuj.equal(s.widok("A").wynik.zwyciezca, G.D);
    oczekuj.equal(s.widok("A").wynik.remis, null);
  });

  scenariusz("Po dogrywce jest zwykły ekran wyniku i następna para", () => {
    const s = remisBD().mija(3_000).oferta("D", 500).mija(10_000);
    oczekuj.equal(s.widok("A").wynik.zwyciezca, G.D);
    s.mija(3_000);
    oczekuj.equal(s.stan.indeks, 1);
    oczekuj.equal(s.stan.licytacja.rodzaj, "ciemno");
  });
});

cecha("Runda 2: Bloker", () => {
  scenariusz("Blokada w rundzie 2 działa podczas zbierania ofert i nie zmienia timera", () => {
    const s = runda2().mija(20_000).blokuje("A", "C");
    oczekuj.equal(s.blad, null);
    oczekuj.equal(s.gracz("A").bloker, "uzyty");
    oczekuj.deepEqual(s.widok("D").licytacja.blokady, [{ kto: G.A, kogo: G.C }]);
    oczekuj.equal(s.widok("D").licytacja.pozostaloMs, 10_000);
  });

  scenariusz("Oferta zablokowanego gracza się nie liczy i nie jest ujawniana", () => {
    const s = runda2({ para: ["egipt 1", "egipt 2"] }).oferta("C", 600).oferta("B", 400).blokuje("A", "C").mija(30_000);
    const w = s.widok("D").wynik;
    oczekuj.equal(w.zwyciezca, G.B);
    oczekuj.equal(w.cena, 400);
    oczekuj.ok(!w.oferty.some((o) => o.gracz === G.C));
    oczekuj.ok(!JSON.stringify(s.widok("D")).includes("600"));
  });

  scenariusz("Zablokowany gracz nie składa oferty w tej parze", () => {
    oczekuj.ok(runda2().blokuje("A", "C").oferta("C", 300).blad);
  });

  scenariusz("Blokować można także po złożeniu własnej oferty", () => {
    oczekuj.equal(runda2().oferta("A", 300).blokuje("A", "D").blad, null);
  });

  scenariusz("Po ujawnieniu ofert, także w dogrywce, blokada jest niedozwolona", () => {
    const s = oferty(runda2(), { A: 300, B: 450, D: 450 }).mija(30_000);
    oczekuj.ok(s.blokuje("A", "D").blad, "na ekranie wyniku");
    s.mija(3_000);
    oczekuj.ok(s.blokuje("A", "D").blad, "w dogrywce");
    oczekuj.ok(s.blokuje("B", "D").blad, "także remisujący");
  });

  scenariusz("Blokada jedynego oferującego sprawia, że para wychodzi z gry", () => {
    const s = runda2().oferta("B", 300).blokuje("A", "B").mija(30_000);
    oczekuj.equal(s.widok("A").wynik.zwyciezca, null);
    oczekuj.equal(s.stan.wyszly.length, 2 + s.stan.historia.filter((h) => h.runda === 1 && h.zwyciezca === null).length);
  });

  scenariusz("Blokada w rundzie 2 obowiązuje tylko do końca bieżącej pary", () => {
    const s = runda2().blokuje("A", "D").mija(33_000).oferta("D", 100);
    oczekuj.equal(s.blad, null);
  });
});

cecha("Runda 2: gracz offline", () => {
  scenariusz("Gracz offline nie składa oferty, a gra nie czeka na niego dłużej niż 30 s", () => {
    const s = oferty(runda2({ para: ["egipt 1", "egipt 2"] }), { A: 300, B: 200 }).mija(30_000);
    oczekuj.equal(s.widok("A").wynik.zwyciezca, G.A);
  });

  scenariusz("Oferta złożona przed rozłączeniem zostaje ważna", () => {
    const s = runda2({ para: ["egipt 1", "egipt 2"] }).oferta("D", 500).mija(30_000);
    oczekuj.equal(s.gracz("D").kolekcja.length, 2);
  });

  scenariusz("Gracz, który wraca w trakcie zbierania, może jeszcze złożyć ofertę", () => {
    const s = runda2().mija(20_000);
    oczekuj.equal(s.widok("D").licytacja.pozostaloMs, 10_000);
    oczekuj.equal(s.oferta("D", 100).blad, null);
  });
});

cecha("Koniec rundy 2", () => {
  scenariusz("Po czwartej parze runda 2 się kończy i zaczyna się runda 3", () => {
    const s = runda2();
    for (let i = 0; i < 3; i++) s.pominLicytacje();
    oczekuj.equal(s.stan.runda, 2);
    s.pominLicytacje();
    oczekuj.equal(s.stan.runda, 3);
    oczekuj.ok(typy(s.zdarzenia).includes("koniec-rundy"));
  });

  scenariusz("Przed rundą 3 każdy gracz dostaje dopłatę 500", () => {
    const s = runda2();
    for (let i = 0; i < 3; i++) s.pominLicytacje();
    Object.assign(s.gracz("A"), { gotowka: 150 });
    Object.assign(s.gracz("B"), { gotowka: 0 });
    Object.assign(s.gracz("C"), { gotowka: 1900 });
    Object.assign(s.gracz("D"), { gotowka: 700 });
    s.pominLicytacje();
    oczekuj.deepEqual(s.stan.gracze.map((g) => g.gotowka), [650, 500, 2400, 1200]);
  });

  scenariusz("Przejście do rundy 3 nie odświeża Blokera", () => {
    const s = runda2().blokuje("A", "D");
    for (let i = 0; i < 4; i++) s.pominLicytacje();
    oczekuj.equal(s.stan.runda, 3);
    oczekuj.equal(s.gracz("A").bloker, "uzyty");
  });

  scenariusz("Pary, które wyszły z gry w rundzie 2, nie są zastępowane", () => {
    const s = runda2();
    const pary = JSON.stringify(s.stan.rundy[3]);
    for (let i = 0; i < 4; i++) s.pominLicytacje();
    oczekuj.equal(JSON.stringify(s.stan.rundy[3]), pary);
  });
});

cecha("Widok gracza w rundzie 2", () => {
  scenariusz("Przed ujawnieniem widać, kto złożył ofertę, ale nie jej kwotę", () => {
    const s = runda2().oferta("A", 400).oferta("B", 250);
    const w = s.widok("C");
    oczekuj.deepEqual(w.licytacja.zlozyli, [G.A, G.B]);
    oczekuj.equal(w.licytacja.mojaOferta, null);
    const tekst = JSON.stringify(w);
    oczekuj.ok(!tekst.includes('"kwota":400') && !tekst.includes('"kwota":250'));
  });

  scenariusz("Gracz widzi swoją własną ofertę w ciemno", () => {
    oczekuj.equal(runda2().oferta("A", 400).widok("A").licytacja.mojaOferta, 400);
  });

  scenariusz("Gracz nie widzi par, które nie zostały jeszcze odkryte", () => {
    const s = runda2().pominLicytacje();
    const loty = lotyWWidoku(s.widok("A"));
    const [p1, p2, p3, p4] = s.stan.rundy[2];
    for (const lot of [...p1, ...p2]) oczekuj.ok(loty.has(lot));
    for (const lot of [...p3, ...p4, ...s.stan.rundy[3].flat()]) oczekuj.ok(!loty.has(lot));
  });

  scenariusz("Widok zbierania ofert pokazuje parę, timer, kto złożył i stan graczy", () => {
    const w = runda2().oferta("C", 100).mija(5_000).widok("A");
    oczekuj.equal(w.licytacja.karty.length, 2);
    oczekuj.equal(w.licytacja.pozostaloMs, 25_000);
    oczekuj.deepEqual(w.licytacja.zlozyli, [G.C]);
    oczekuj.equal(w.gracze.length, 4);
    oczekuj.ok(w.gracze.every((g) => typeof g.gotowka === "number" && g.bloker));
  });

  scenariusz("Po ujawnieniu widać wszystkie oferty, ale nie wartości kart", () => {
    const s = oferty(runda2({ para: ["egipt 1", "egipt 2"] }), { A: 300, B: 450, C: 200 }).mija(30_000);
    const w = s.widok("A");
    oczekuj.deepEqual(w.wynik.oferty.map((o) => o.gracz).sort(), [G.A, G.B, G.C]);
    let wartosci = 0;
    JSON.stringify(w, (klucz, v) => { if (klucz === "wartosc") wartosci++; return v; });
    oczekuj.equal(wartosci, 10, "tylko wartości z dwóch kart wiedzy A");
  });
});

function lotyWWidoku(widok) {
  const loty = new Set();
  JSON.stringify({ ...widok, mojaWiedza: [], pokazanaWiedza: [] }, (klucz, v) => {
    if (klucz === "lot") loty.add(v);
    return v;
  });
  return loty;
}

cecha("Runda 2: szczegóły ekranu wyniku", () => {
  scenariusz("Ekran remisu ma jawnie ustawione pole losowania", () => {
    const s = oferty(runda2(), { B: 450, D: 450 }).mija(30_000);
    oczekuj.equal(s.widok("A").wynik.losowanie, false);
  });
});
